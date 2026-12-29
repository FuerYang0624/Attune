"""Offline desktop network regressions. No external requests, cookies or media."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json
import os
import sys
import tempfile
import threading
import time
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('network is disabled in this test')


def check(root):
    from attune import discovery, server, vocal_ai
    import requests

    client = server.app.test_client()
    gate = threading.Event()
    provider_started = threading.Event()
    calls = []
    rows = [{'song_name': 'Fixture', 'singers': 'Sample', 'rank': 1,
             'identifier': '42', 'source_id': 'NeteaseMusicClient'}]

    def stalled():
        calls.append('slow')
        provider_started.set()
        gate.wait(4)
        return []

    # A stalled overseas chart must not block the rest of the application.
    charts = discovery.ChartAggregator(str(root / 'charts.json'))
    jobs = [('netease', 'Available', 1, lambda: rows), ('apple', 'Slow', 1, stalled)]
    with (patch.object(discovery, 'CHART_JOBS', jobs),
          patch.object(server, 'CHARTS', charts),
          patch.object(server, '_background_downloads', return_value=[]),
          patch.object(vocal_ai, 'runtime_capabilities', return_value={}),
          patch.object(discovery, '_fetch_artist_studio_catalog', return_value=[])):
        try:
            charts.get_charts(wait_timeout=0)
            # Explicitly stall the provider before measuring bootstrap. The
            # UI is now fast enough to return before this thread is scheduled.
            assert provider_started.wait(timeout=2)
            started = time.monotonic()
            initial = client.get('/api/bootstrap').get_json()
            elapsed = time.monotonic() - started
            assert initial['charts']['refresh_pending'] and elapsed < 1.5
            assert len(calls) == 1 and initial['sources']
            assert all(src['default'] for src in initial['sources'])
            gate.set()
            actual = client.get('/api/charts?platforms=1').get_json()
            assert actual['top100'][0]['song_name'] == 'Fixture' and len(calls) == 1
            charts._cache['updated_at'] = 0
            gate.clear()
            started = time.monotonic()
            assert charts.with_platform_lists()['top100'] == actual['top100']
            assert time.monotonic() - started < 1
        finally:
            gate.set()
            assert charts._refresh_done.wait(timeout=2)
    print(f'PASS cold bootstrap {elapsed:.3f}s with a stalled provider, shared refresh, cached source charts')

    gate.clear()
    calls.clear()
    with patch.object(discovery, '_fetch_artist_studio_catalog', lambda *_: stalled()):
        try:
            assert discovery._artist_batches(['fixture'], 0.03) == ([], True)
            assert discovery._artist_batches(['fixture'], 0.03) == ([], True)
            assert len(calls) == 1
        finally:
            gate.set()

    # The first page and subsequent pages use the same public catalogue. They
    # must not eagerly probe streams, or lose numeric IDs needed for playback.
    def public_json(url, **options):
        assert options.get('verify', True) and url.startswith('https://')
        entry = {'id': 7654, 'mid': 'fixture', 'title': 'Fixture', 'interval': 200,
                 'singer': [{'name': 'Sample'}], 'album': {'mid': 'album'}}
        response = requests.Response()
        response.status_code = 200
        response._content = json.dumps({'req_1': {'data': {'body': {'song': {'list': [entry]}}}}}).encode()
        return response

    with (patch.object(requests, 'post', side_effect=public_json) as post,
          patch.object(server, '_probe_audio_info') as probe,
          patch.object(server.MANAGER, 'client') as external):
        events = client.get('/api/search?q=Fixture&sources=QQMusicClient,QQMusicClient').get_data(as_text=True)
        assert events.count('event: result') == 1 and 'event: done' in events
        track = server.META_CACHE.get('QQMusicClient:fixture')
        assert track['qq_song_id'] == '7654' and track['needs_resolve']
        page = client.get('/api/search/page?q=Fixture&page=2&sources=QQMusicClient').get_json()
        assert page['tracks'] == [track]
        assert [c.kwargs['json']['req_1']['param']['page_num'] for c in post.call_args_list] == [1, 2]
        assert not probe.called and not external.called
    with (patch.object(requests, 'post') as post, patch.object(requests, 'get') as get):
        post.return_value.status_code = 200
        post.return_value.json.return_value = {'code': 0, 'req_1': {'code': 2001}}
        hint = {'mid': 'hint', 'id': 123, 'name': 'Demo', 'singer': 'Tester'}
        get.return_value.json.return_value = {'data': {'song': {'itemlist': [hint]}}}
        assert discovery.qq_catalogue('Demo', 10)[0]['mid'] == 'hint'
        assert discovery.qq_catalogue('Demo', 10, 2) == [] and get.call_count == 1
        assert post.call_count == 4
        complete = {'name': 'Demo', 'mid': 'full', 'interval': 207}
        post.return_value.json.side_effect = [
            {'code': 0, 'req_1': {'code': 2001}},
            {'req_1': {'data': {'body': {'song': {'list': [{}, complete]}}}}},
        ]
        assert discovery.qq_catalogue('Demo', 10, 2) == [complete] and get.call_count == 1
        post.return_value.status_code = 429
        assert discovery.qq_catalogue('Demo', 10, 2) == [] and post.call_count == 7
    with (patch.object(requests, 'post', side_effect=requests.Timeout()),
          patch.object(requests, 'get') as get, patch.object(server, '_probe_audio_info') as probe):
        get.return_value.status_code = 200
        get.return_value.json.return_value = {'data': [
            {'song': 'Sample' + str(i), 'singer': 'Tester', 'mid': 'Test' + str(i),
             'time': '2011-03-24', 'interval': interval}
            for i, interval in enumerate(['5分17秒', '3分5秒', '2:24', '', 210])
        ]}
        backup = server._direct_qq_turbo_records('Sample', limit=18, catalog_page=2)
        assert get.call_count == 1 and get.call_args.kwargs['params']['page'] == 2 and not probe.called
        assert {r['identifier']: r['duration_sec'] for r in backup} == {
            'Test0': 317, 'Test1': 185, 'Test2': 144, 'Test3': 0, 'Test4': 210}
    print('PASS no eager audio resolution, single-source search, public hints, consistent page IDs and artist job sharing')

    # Apple returns the first n items regardless of offset. No preview URL
    # or playback keys may be transferred from a directory to the player.
    def directory(url, **options):
        reply = requests.Response()
        reply.status_code = 200
        if url == 'https://itunes.apple.com/search':
            assert options.get('allow_redirects') is False
            rows = [{'trackId': str(i), 'trackName': 'Sample', 'artistName': 'Example',
                     'previewUrl': 'must-be-discarded', 'trackTimeMillis': 145000}
                    for i in range(options['params']['limit'])]
            body = {'results': rows}
        elif url.startswith('https://c.musicapp.migu.cn'):
            raise requests.Timeout()
        else:
            assert url.startswith('https://pd.musicapp.migu.cn/MIGUM3.0/')
            start = (options['params']['pageNo'] - 1) * 20
            count = 20 if options['params']['text'] == 'Paging' else 1
            body = {'songResultData': {'result': [{'copyrightId': 'mg'+str(i+1), 'contentId':str(i+10),
                    'name': 'Sample', 'singers':[{'name':'Example'}],
                    'rateFormats':[{'formatType':'SQ','url':'private-address'}]} for i in range(start,start+count)]}}
        reply._content = json.dumps(body).encode()
        return reply

    with (patch.object(requests, 'get', side_effect=directory),
          patch.object(server, '_probe_audio_info') as probe, patch.object(server.MANAGER, 'client') as external):
        events = ''.join(server.search_stream('Sample', ['MiguMusicClient', 'AppleMusicClient'], 3))
        assert events.count('event: result') == 4 and 'MiguMusicClient:mg1' in events
        assert 'must-be-discarded' not in events and 'AppleMusicClient:2' in events
        test_client = server.app.test_client()
        migu_pages = [test_client.get('/api/search/page?q=Paging&sources=MiguMusicClient&page='+str(n))
                      .get_json()['tracks'] for n in (1,2)]
        assert [t['identifier'] for batch in migu_pages for t in batch] == ['mg'+str(i) for i in range(1,41)]
        with patch.object(server, '_migu_catalog_rows', return_value=[]) as query:
            selected, = server._migu_candidates('Sample Example', 'mg39')
            assert selected['contentId'] == '48' and selected['rateFormats'] == [{'formatType':'SQ'}]
            assert 'private-address' not in str(selected)
            query.assert_not_called()
            assert not server._migu_candidates('Sample Example', 'missing')
            query.assert_called_once_with('Sample Example', 1, 20)
        page = server._direct_apple_catalog('Sample', 3, catalog_page=2)
        assert [t['identifier'] for t in page] == ['3','4','5']
        assert all(t['catalog_only'] and t['needs_resolve'] and not t['lossless'] for t in page)
        assert not probe.called and not external.called
    print('PASS complete default catalogue, alternate Migu host and Apple metadata isolation')

    image = (Path(__file__).resolve().parents[1] / 'attune/web/assets/icons/attune_moon_ru.png').read_bytes()
    url = 'https://example.invalid/offline.png'

    def response(body):
        r = requests.Response()
        r.status_code = 200
        r._content = body
        r._content_consumed = True
        return r

    with patch.object(server._COVER_SESSION, 'get', return_value=response(b'<html>Unavailable</html>')):
        assert client.get('/api/cover-url', query_string={'u': url}).status_code == 502
        assert url not in server._COVER_CACHE
    with patch.object(server._COVER_SESSION, 'get', return_value=response(image)) as get:
        with ThreadPoolExecutor(6) as pool:
            assert all(item == (image, 'image/png') for item in pool.map(server._fetch_cover_cached, [url] * 6))
        assert get.call_count == 1 and get.call_args.kwargs.get('verify', True)
        server._COVER_CACHE.clear()
        assert server._fetch_cover_cached(url) == (image, 'image/png') and get.call_count == 1
    print('PASS bad cover rejection, concurrent image deduplication and persistent cache')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=tmp, ATTUNE_DOWNLOAD_DIR=tmp, MUSICDL_ACCESS_KEY='')
        check(Path(tmp))
