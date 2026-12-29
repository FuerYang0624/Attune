"""Fresh desktop profile, synthetic responses only. No outbound network is permitted."""
from contextlib import ExitStack
import mimetypes
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('Unexpected external request')


class Reply:
    def __init__(self, data=b'', status=200):
        self.body, self.status_code = data, status
        self.headers = {'Content-Type': 'audio/mpeg', 'Content-Length': str(len(data))}
        self.closed = False
        self.read = 0

    def iter_content(self, chunk_size):
        for i in range(0, len(self.body), chunk_size):
            self.read += chunk_size
            yield self.body[i:i + chunk_size]

    def close(self):
        self.closed = True

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()


def check():
    from attune import server as app
    client = app.app.test_client()
    song = dict(track_id='QQMusicClient:one', source_id='QQMusicClient', identifier='one',
                song_name='Fixture', singers='A', duration_sec=200)
    other = dict(song, track_id='NeteaseMusicClient:901', source_id='NeteaseMusicClient',
                 identifier='901', catalog_only=True)
    variant = dict(other, song_name='Fixture (Live)', identifier='902', track_id='NeteaseMusicClient:902')
    app.META_CACHE.put_many([other, variant])

    def recording(key):
        url = 'https://example.invalid/' + key
        app.aq.remember_probe(url, b'\xff\xfb\xe0\x00' + bytes(4092))
        return dict(url=url, ext='mp3', headers={}, size_bytes=8000000, file_size='8MB',
                    quality_tier='high', lossless=False)

    def direct(ident, quality, song_id):
        return recording('one') if quality == 'high' else None

    with ExitStack() as stack:
        for name in ('_direct_qq_turbo_records', '_direct_kugou_turbo_records', '_direct_soda_turbo_records',
                     '_direct_kuwo_search_records', '_direct_netease_turbo_records'):
            stack.enter_context(patch.object(app, name, return_value=[]))
        stack.enter_context(patch.object(app, '_direct_migu_resolve_for_quality', return_value=None))
        primary = stack.enter_context(patch.object(app, '_direct_qq_vkeys_url', side_effect=direct))
        alternate = stack.enter_context(patch.object(app, '_direct_netease_id_url', return_value=recording('two')))
        req = dict(track=song, track_id=song['track_id'], quality='hires', force_quality=True)
        first = client.post('/api/resolve', json=req)
        assert first.status_code == 200, first.data
        one = first.get_json()
        assert one['identifier'] == 'one' and [c.kwargs['quality'] for c in primary.call_args_list] == ['hires', 'high']
        assert not alternate.called
        locked = client.post('/api/resolve', json={**req, 'exact_source': True})
        assert locked.status_code == 503, 'A pin must not silently change to a different source'
        previous = dict(one, _merged_sources=[variant, other, dict(track_id='uncached:3', download_url='https://invalid')])
        repeat = dict(req, track=previous, failed_stream=True)
        two = client.post('/api/resolve', json=repeat)
        assert two.status_code == 200, two.data
        assert two.get_json()['identifier'] == '901' and two.get_json()['track_id'] == song['track_id']
        assert [c.args[0] for c in alternate.call_args_list] == ['901']
        previous['_merged_sources'] = [variant]
        assert client.post('/api/resolve', json=repeat).status_code == 503
        assert alternate.call_count == 1
    print('PASS default tier fallback, alternate ID, failed URL exclusion, pin and version boundaries')

    url = '/api/stream/' + one['token']
    body = b'\xff\xfb\xe0\x00' + bytes(range(256)) * 3000
    with patch.object(app.requests, 'get', side_effect=[Reply(status=416), Reply(body)]) as get:
        assert app._probe_audio_info('https://example.invalid/fixture') == (True, len(body))
        assert 'Range' not in get.call_args.kwargs['headers']
    for start, end in ((0, 1), (16383, 49152), (len(body) - 3, len(body) - 1)):
        source = Reply(body)
        with patch.object(app.requests, 'get', side_effect=([Reply(status=416)] if not start else []) + [source]) as get:
            with client.get(url, headers={'Range':f'bytes={start}-{end}'}) as result:
                assert result.status_code == 206 and result.data == body[start:end+1]
                assert result.headers['Content-Range'] == f'bytes {start}-{end}/{len(body)}'
                assert result.content_length == end-start+1
            assert source.closed and get.call_args.kwargs.get('verify', True)
            if not start:
                assert get.call_count == 2 and source.read < len(body)
    with patch.object(app.requests, 'get', return_value=Reply(body)) as get:
        with client.head(url) as response:
            assert response.status_code == 200 and not response.data
        assert get.return_value.closed
        assert client.get(url, headers={'Range': 'bytes=99999999-'}).status_code == 416
    for denied in (401, 403, 429):
        with patch.object(app.requests, 'get', return_value=Reply(status=denied)) as get:
            assert client.get(url, headers={'Range': 'bytes=0-'}).status_code == 502
            assert get.call_count == 1
    with patch.object(app.requests, 'get', side_effect=app.requests.ConnectionError('private URL')):
        assert b'private URL' not in client.get(url).data
    with patch.object(mimetypes, 'guess_type', return_value=('text/plain', None)):
        with client.get('/static/app.js') as result:
            assert result.mimetype == 'text/javascript'
    print('PASS range-rejecting and range-ignoring hosts, HEAD cleanup, denied access and script MIME')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=tmp, ATTUNE_DOWNLOAD_DIR=str(Path(tmp) / 'downloads'))
        check()
