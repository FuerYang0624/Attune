"""Offline LAN handoff checks. No client credentials, upstream traffic or media."""
import os
from pathlib import Path
import sys
import tempfile
from unittest.mock import patch
from email.utils import formatdate

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from check_playback import offline


def check():
    from attune import server
    client = server.app.test_client()
    token = 'a' * 16
    tid = 'chart:fixture:2'
    track = dict(track_id=tid, song_name='Fixture', singers='Example', source_id='NeteaseMusicClient',
                 identifier='121', duration_sec=210, duration='3:30')
    payload = dict(track, token=token, quality_tier='hires', ext='flac', extra='secret')
    entry = dict(token=token, source=track['source_id'], payload=payload, download_url='https://offline.invalid/audio.flac',
                 ext='flac', headers={}, cookies={'hidden':'secret'})
    server.REGISTRY._tracks[token] = entry
    post = dict(track=track, playing=True, playing_token=token, playing_duration=210,
                position_sec=82, **{'from':'desktop'})

    def beat(addr='127.0.0.1', **kw):
        r = client.post('/api/sync/handoff', json={**post, **kw}, environ_base={'REMOTE_ADDR':addr})
        assert r.status_code == 200 and token not in r.text
        assert token not in client.get('/api/sync/handoff').text

    def resolve(**kw):
        r = client.post('/api/resolve', json={'handoff':True, 'track_id':tid, 'quality':'hires', **kw},
                        environ_base={'REMOTE_ADDR':'192.168.1.5'})
        assert r.status_code == 200 and 'secret' not in r.text
        return r.get_json()

    with patch.object(server, '_find_any_record', return_value=track), patch.object(
            server, 'smart_resolve_track', return_value=('fallback', {'token':'fallback'})) as normal:
        beat()
        result = resolve()
        assert result['token'] == token and result['stream_duration'] == 210
        assert result['quality_tier'] == 'hires' and not normal.called
        for overrides in ({'track_id':'other'}, {'handoff':False}, {'force_refresh':True}, {'exact_source':True}):
            assert resolve(**overrides)['token'] == 'fallback'
        payload['stream_duration'] = 30
        assert resolve()['token'] == 'fallback'
        payload.pop('stream_duration')
        server._HANDOFF_STATE['desktop_now_playing']['updated_at'] -= 50
        assert resolve()['token'] == 'fallback'
        for kw in ({'playing_duration':30}, {'playing':False}, {'playing_token':'bogus'},
                   {'track':dict(track, singers='Other')}, {'track':dict(track, identifier='222')},
                   {'addr':'192.168.1.5'}):
            beat(**kw)
            assert resolve()['token'] == 'fallback', kw

        # A manual source change keeps the old queue ID while the registry
        # holds the ID of the exact provider recording now playing.
        provider_id = 'NeteaseMusicClient:121'
        payload['track_id'] = provider_id
        beat()
        alias = resolve()
        assert alias['token'] == token and alias['track_id'] == tid and payload['track_id'] == provider_id
        assert resolve(track_id=provider_id)['token'] == 'fallback'
        for bad in (None, '', '-1', '0000', 'unknown', 'undefined', 'null', 'demo', 'invalid/path'):
            with patch.dict(payload, identifier=bad):
                beat(track=dict(track, identifier=bad))
                assert resolve()['token'] == 'fallback', bad
        for bad in ({'source_id':'QQMusicClient'}, {'singers':'Other'}, {'song_name':'Fixture Live'},
                    {'duration_sec':149}, {'identifier':'323'}, {'is_preview':True}):
            beat(track={**track, **bad})
            assert resolve()['token'] == 'fallback', bad
        for bad in ({'duration_sec':30}, {'duration_sec':0,'duration':''}, {'stream_duration':120}):
            with patch.dict(payload, **bad):
                beat()
                assert resolve()['token'] == 'fallback', bad
        with patch.dict(entry, source='QQMusicClient'):
            beat()
            assert resolve()['token'] == 'fallback'
        payload['track_id'] = tid

    with patch.object(server.time, 'time', return_value=1700000000):
        policy = server._relay_cache_control
        date = formatdate(1699999970, usegmt=True)
        expires = formatdate(1700000060, usegmt=True)
        assert policy({'Cache-Control':'public, max-age=99999'}) == 'private, max-age=7200'
        assert policy({'Cache-Control':'max-age=120', 'Age':'18'}) == 'private, max-age=102'
        assert policy({'Date':date, 'Expires':expires}) == 'private, max-age=60'
        assert policy({'Date':date, 'Expires':expires, 'Age':'50'}) == 'private, max-age=40'
        assert policy({'Cache-Control':'No-Store, max-age=30'}) == 'no-store'
        for h in ({}, {'Cache-Control':'max-age=30', 'Age':'30'}, {'Expires':'0'},
                  {'Cache-Control':'No-Cache, max-age=60'}, {'Cache-Control':'max-age=0,max-age=60'},
                  {'Cache-Control':'max-age=60','Pragma':'no-cache'}):
            assert policy(h) == 'private, no-cache', h

    url = '/api/stream/' + token
    with patch.object(server.requests, 'get') as load:
        up = load.return_value
        up.status_code = 206
        up.headers = {'Content-Type':'audio/flac', 'ETag':'"file1"', 'Last-Modified':date,
                      'Cache-Control':'private, max-age=600', 'Age':'12',
                      'Content-Range':'bytes 128-131/999', 'Content-Length':'4'}
        up.iter_content.side_effect = lambda **kw: iter([b'test'])
        for flag in ('', '?handoff=1'):
            r = client.get(url + flag, headers={'Range':'bytes=128-131', 'If-Range':'"file1"'})
            assert r.status_code == 206 and r.data == b'test'
            assert r.headers['Content-Range'] == 'bytes 128-131/999'
            sent = load.call_args.kwargs['headers']
            assert sent['Range'] == 'bytes=128-131'
            if flag:
                assert sent['If-Range'] == r.headers['ETag'] == '"file1"'
                assert r.headers['Last-Modified'] == date
                assert r.headers['Cache-Control'] == 'private, max-age=588'
            else:
                assert 'If-Range' not in sent and 'ETag' not in r.headers
                assert r.headers['Cache-Control'] == 'private, no-cache'
            r.close()
        up.status_code = 416
        up.headers = {'Content-Range':'bytes */999'}
        r = client.get(url+'?handoff=1', headers={'Range':'bytes=1000-'})
        assert r.status_code == 416 and r.headers['Content-Range'] == 'bytes */999'
        r.close()
    print('PASS LAN relay identity and manual source aliases, local heartbeat, preview/expiry fallback, private TTL and If-Range')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(ATTUNE_DATA_DIR=tmp, ATTUNE_DOWNLOAD_DIR=str(Path(tmp) / 'downloads'))
        check()
