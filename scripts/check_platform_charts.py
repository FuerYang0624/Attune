"""Exercise cross-source chart order and cache migration without using the network."""
import json
import os
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('network is disabled in this test')


def run(tmp):
    from attune import discovery as d, server

    def source(name, songs):
        return [{'song_name':f'Test {n}', 'singers':'Fixture', 'rank':i,
                 'identifier':f'{name}-{n}', 'source_id':name,
                 'platform_label':name} for i, n in enumerate(songs, 1)]

    jobs = [
        ('netease', 'A', 1, lambda: source('NeteaseMusicClient', list(range(100)))),
        ('qq', 'B', 1, lambda: source('QQMusicClient', list(range(199, 99, -1)))),
        ('kugou', 'C', 1, lambda: source('KugouMusicClient', list(range(140, 40, -1)))),
        ('netease_soar', 'D', .5, lambda: source('NeteaseMusicClient', [188, 89, 47])),
    ]
    path = tmp / 'charts.json'
    client = server.app.test_client()
    with patch.object(d, 'CHART_JOBS', jobs):
        charts = d.ChartAggregator(str(path))
        data = charts.get_charts(force_refresh=True)
        assert len(data['top100']) == 100
        assert set(data['platform_lists']) == {'netease','qq','kugou'}
        for pid, _, _, original in jobs[:3]:
            rows = data['platform_lists'][pid]
            assert [r['identifier'] for r in rows] == [r['identifier'] for r in original()]
            assert [r['rank'] for r in rows] == list(range(1,101))
            assert any(not r['aggregate_rank'] for r in rows)
        assert data['platform_lists']['qq'][0]['track_id'] != data['top100'][0]['track_id']
        # An earlier release cached only the composite. Upgrade once when opening the page.
        data.pop('platform_lists')
        path.write_text(json.dumps(data))
        with patch.object(server, 'CHARTS', d.ChartAggregator(str(path))):
            normal = client.get('/api/charts').get_json()
            assert 'platform_lists' not in normal
            full = client.get('/api/charts?platforms=1').get_json()
            restored = full['platform_lists']['netease'][-1]
            assert restored['rank'] == 100
            assert server.META_CACHE.get(restored['track_id'])['identifier'] == 'NeteaseMusicClient-99'
            with patch.object(d, 'CHART_JOBS', [('qq', 'B', 1, lambda: [])]):
                stale = client.get('/api/charts?platforms=1&refresh=1').get_json()
                assert stale['refresh_failed'] and stale['platform_lists'] == full['platform_lists']
            # Keep two distinct lists from a provider in a genre category.
            with patch.object(d, '_fetch_cat_chart_jobs', return_value=[
                    ('qq_kr', 'K', 1, jobs[1][3]), ('qq_jp', 'J', 1, jobs[0][3])]):
                category = client.get('/api/charts?category=jpkr&platforms=1').get_json()
                assert set(category['platform_lists']) == {'qq_kr', 'qq_jp'}
                assert category['platform_lists']['qq_kr'][0]['song_name'] == 'Test 199'
                assert category['platform_lists']['qq_jp'][0]['song_name'] == 'Test 0'
    with patch.object(d.requests, 'post') as post:
        post.return_value.json.return_value = {'playlist': {
            'trackIds':[{'id':n} for n in [10,20,30]],
            'tracks':[{'id':n, 'name':f'Test {n}'} for n in [10,30]]}}
        native = d._fetch_netease_chart('1','netease','A')
        assert [r['rank'] for r in native] == [1,3]
    print('PASS platform charts, source ids, records outside composite, missing ranks, cache migration, failed refresh and categories')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as root:
        os.environ.update(HOME=root, ATTUNE_DATA_DIR=root, ATTUNE_DOWNLOAD_DIR=root, MUSICDL_ACCESS_KEY='')
        run(Path(root))
