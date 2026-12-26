"""Offline LAN, import and cloud failure checks. Run with .venv/bin/python scripts/check_sync.py."""
import json
import os
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.dont_write_bytecode = True


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('Network access forbidden')


def check(root):
    from attune import server, sync
    assert Path(server.DATA_DIR).parent == root
    client = server.app.test_client()
    desktop = dict(song_name='Sample A', singers='Lab / Two', track_id='desktop:1')
    phone = dict(title='sample a', artist='Lab', id='phone:2')
    other = dict(song_name='Sample B', singers='Lab', track_id='desktop:3')
    old, new = 1700000000, 1700000100
    local = dict(playlists=[dict(id='favorites', name='我喜欢的音乐', tracks=[desktop])],
                 history=[dict(desktop, played_at=old * 1000 + 800), dict(other, played_at=new + 1)])
    remote = dict(playlists=[dict(id='fav', tracks=[phone, other, phone])],
                  history=[dict(phone, played_at=str(new))],
                  user_comments=[dict(desktop, id='comment:1', content='Fixture', ts=old * 1000)])
    for left, right in [(local, remote), (remote, local)]:
        merged = sync.merge_sync_bundles(left, right)
        assert [row['played_at'] for row in merged['history']] == [new + 1, new]
        assert len(merged['playlists']) == 1 and len(merged['playlists'][0]['tracks']) == 2
        assert merged == sync.merge_sync_bundles(merged, right)
    server.PLAYLISTS.replace_all(local['playlists'])
    server.HISTORY.replace_all(local['history'])
    for _ in range(2):
        response = client.post('/api/sync/lan-merge', json=remote)
        assert response.status_code == 200, response.data
        data = response.get_json()
        assert data['ok'] and [t['played_at'] for t in data['history']] == [new + 1, new]
        assert len(data['user_comments']) == 1 and len(server.PLAYLISTS.get_favorite_tracks()) == 2
    snapshot = server.HISTORY.list()
    for invalid in ([], {'history':'broken'}, {'taste':[]}, {'playlists':2}):
        assert client.post('/api/sync/lan-merge', json=invalid).status_code == 400
        assert snapshot == server.HISTORY.list()
    backup = {'playlists':[dict(id='one',name='Offline set',tracks=[desktop, desktop, other])]}
    for expected in [(1, 2), (0, 0)]:
        result = client.post('/api/playlists/import-json', json=backup).get_json()
        assert (result['imported_playlists'], result['imported_tracks']) == expected
    print('PASS LAN persistence, timestamps, favorites, repeated merge and import')

    failures = []
    for provider in ('gist', 'webdav'):
        server.SYNC.update_config(dict(provider=provider, gist_id='dummy', gist_token='dummy',
                                       webdav_url='https://offline.invalid/sync.json',
                                       webdav_user='dummy', webdav_pass='dummy'))
        for case in ['timeout', 'denied', 'blank', 'invalid', 'type', 'error', 'valid'] + (
                ['truncated', 'missing-id'] if provider == 'gist' else []):
            body = {'blank':'', 'invalid':'{', 'type':'{"history":"bad"}', 'error':'{"error":"denied"}'}.get(case, json.dumps(remote))
            if provider == 'gist':
                body = json.dumps({'files':{'attune-cloud-sync.json':dict(content=body,truncated=case=='truncated')}})
            with patch.object(sync, 'requests') as http:
                read = http.get.return_value
                read.status_code = {'denied':403, 'missing-id':404}.get(case, 200)
                read.text = body
                read.json.side_effect = lambda: json.loads(body)
                http.patch.return_value.status_code = 200
                http.patch.return_value.json.return_value = {'id':'dummy'}
                http.put.return_value.status_code = 204
                if case == 'timeout':
                    http.get.side_effect = TimeoutError('offline')
                resp = client.post('/api/sync/run', json={'direction':'merge'})
                assert http.get.called, (provider, case, 'GET skipped')
                writes = [name for name in ('request','post','patch','put') if getattr(http,name).called]
                if case == 'valid':
                    assert resp.status_code == 200 and resp.get_json()['ok'], resp.data
                    assert ('patch' if provider == 'gist' else 'put') in writes
                    assert server.HISTORY.list() == snapshot
                elif resp.status_code != 400 or writes:
                    failures.append((provider,case,resp.status_code,writes))
    assert not failures, failures
    print('PASS WebDAV/Gist failures do not write')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=str(root/'data'), ATTUNE_DOWNLOAD_DIR=str(root/'downloads'))
        check(root)
