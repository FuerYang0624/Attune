"""Offline: search the same 57 desktop clients through the phone bridge."""
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import wave
from threading import Event
from unittest.mock import patch, Mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('Unexpected network request')


def check():
    from attune import server
    from attune.sync import portable_bundle
    code = (ROOT / 'mobile/www/source-hub.js').read_text()
    rows = [json.loads(row) for row in re.findall(r'^    (\["[^\n]+\]),$', code, re.M)]
    assert [r[0] + 'MusicClient' for r in rows] == server.SOURCE_ORDER
    assert len({r[-1] for r in rows}) == len(server.SOURCE_ORDER)
    for name, label, category, key in rows:
        metadata = server.SOURCE_METADATA[name + 'MusicClient']
        assert label == metadata['label'] and category == metadata['cat']
    client = server.app.test_client()
    sources = client.post('/api/sync/lan-merge', json={}).get_json()['catalogue_sources']
    assert sources == server.SOURCE_ORDER == client.get('/api/sync/handoff').get_json()['catalogue_sources']
    # Isolated field run: no relay, filenames, artist constraints or writes.
    sample = {'name': '样本', 'tracks': [
        {'song_name':'磁盘 样本', 'singers':'不同署名'},
        {'song_name':'本地', 'track_id':'local:20'},
        {'song_name':'路径', 'localUri':'file:///private'},
        {'song_name':'未下载', 'singers':'测试', 'track_id':'a:73', 'token':'private', 'duration_sec':30},
    ]}
    root = Path(os.environ['ATTUNE_DOWNLOAD_DIR'])
    assert root.resolve() == Path(server.get_active_download_dir()).resolve()
    root.mkdir(exist_ok=True)
    with wave.open(str(root/'磁盘样本 - 测试者.wav'), 'wb') as silent:
        silent.setparams((1, 2, 44100, 44100, 'NONE', 'NONE'))
        silent.writeframes(bytes(88200))
    assert [t['song_name'] for t in server._background_downloads()] == ['磁盘样本']
    before = server.PLAYLISTS.export_all()
    with patch.object(server.PLAYLISTS, 'export_all', return_value={'playlists':[sample]}):
        reply = client.post('/api/sync/lan-merge', json={'catalogue_only':True,'history':[{'song_name':'禁止合并'}]})
        assert reply.status_code==200 and 'no-store' in reply.headers['Cache-Control']
        assert reply.get_json()=={'ok':True,'catalogue_only':True,'excluded_downloads':True,'playlists':[
            {'id':'catalogue-0','name':'样本','tracks':[{'song_name':'未下载','singers':'测试','track_id':'catalogue:0:3'}]}]}
    assert server.PLAYLISTS.export_all() == before
    with patch.object(server, '_volume_scan_pending',return_value=True), \
         patch.object(server, '_background_downloads',side_effect=AssertionError('no blocking scan')):
        assert client.post('/api/sync/lan-merge',json={'catalogue_only':True}).get_json()['excluded_downloads'] is False
    # A Soda playlist is different from a NetEase playlist *about* Soda.
    # IDs exceed JavaScript's safe integer range. Shared cases are also in
    # check_phone_catalogues.cjs, with the same cover template and pagination.
    from attune import discovery
    pid = '7205557074331320323'
    cover = {'urls':['https://p3.douyinpic.com/img/'], 'uri':'tos-cn-i-test/ab',
             'template_prefix':'tplv-b829550vbb'}
    playlist = {'title':'春季新声', 'count_tracks':2, 'url_cover':cover, 'id':pid}
    def get(url, params, **kwargs):
        assert kwargs.get('verify', True) and not kwargs['allow_redirects']
        if url.endswith('/luna/search/playlist'):
            assert params['q'] == '春季' and params['cursor'] == 20
            data = {'result_groups':[{'data':[{'entity':{'playlist':playlist}}]*2}]}
        else:
            assert url.endswith('/luna/pc/playlist/detail') and params['playlist_id'] == pid
            first = params['cursor'] == '0'
            track = {'id': '7305557074331320324' if first else '7305557074331320325',
                     'name':'春季小雨' if first else '春季夜晚', 'artists':[{'name':'测试者'}],
                     'duration':213000, 'album':{'url_cover':cover}}
            data = {'playlist':playlist, 'media_resources':[{'entity':{'track':track}}],
                    'next_cursor':'20', 'has_more':first}
        return Mock(status_code=200, json=lambda: data)
    with patch.object(discovery.requests, 'get', side_effect=get):
        found = discovery._browse_soda_plaza(keyword='春季', page=2)
        assert len(found) == 1 and found[0]['raw_id'] == pid and found[0]['platform'] == 'soda'
        assert found[0]['cover_url'].endswith('-image.image')
        tracks = discovery._fast_soda_playlist(found[0]['url'])['tracks']
        assert [r['song_name'] for r in tracks] == ['春季小雨', '春季夜晚']
        assert all(r['duration_sec'] == 213 and r['needs_resolve'] and not r['lossless'] for r in tracks)
    url = '/api/search/mobile'
    caps = client.get(url)
    assert caps.get_json() == {'app':'Attune','sources':sources} and 'no-store' in caps.headers['Cache-Control']
    for invalid in (None, {}, [], {'q': ''}, {'q': 't', 'sources': ['fake']},
                    {'q': 'x', 'sources': [{}]}, {'q': 'x', 'sources': []},
                    {'session': 'x', 'cursor': 0}, {'session': 'a'*32, 'cursor': True}):
        assert client.post(url, json=invalid).status_code == 400
    assert client.post(url, json={'session': 'a'*32, 'cursor': 1}).status_code == 410
    calls = []
    gate = Event()

    def provider(source):
        def lookup(q, limit, catalog_page):
            calls.append((source, q))
            if source == sources[-1]:
                assert gate.wait(5)
            return [dict(server._catalog_entry(source, str(i), '原声样本', '样本歌手', '测试', 245, ''),
                         token='b'*16, cookies={'test': 'desktop-only'}, headers={'host': 'desktop-only'},
                         download_url='https://desktop-only.invalid/media', localUri='file:///desktop-only',
                         catalog_only=source == 'AppleMusicClient') for i in range(2)]
        return lookup

    def request(body):
        result = client.post(url, json=body)
        assert result.status_code == 200 and 'no-store' in result.headers['Cache-Control']
        assert b'desktop-only' not in result.data and b'"token"' not in result.data
        return result.get_json()

    with patch.dict(server._CATALOG_PROVIDERS, {s: provider(s) for s in sources}, clear=True):
        try:
            first = request({'q': '原声样本'})
            assert first['rows'] and not first['done']
            assert request({'q': '原声样本'})['session'] == first['session']
            assert client.post(url, json=dict(session=first['session'], cursor=-1)).status_code == 400
        finally:
            gate.set()
        found = list(first['rows'])
        while not first['done']:
            first = request(dict(session=first['session'], cursor=first['cursor']))
            found.extend(first['rows'])
        assert sorted(calls) == sorted((s, '原声样本') for s in sources)
        assert len({r['track_id'] for r in found}) == len(sources)*2
        assert all(t['ref'] == 'b'*16 and 'token' not in t for t in found)
        assert all(t['catalog_only'] for t in found if t['source_id'] == 'AppleMusicClient')
        assert 'ref' not in portable_bundle({'history': found})['history'][0]
        only = request({'q': '新搜索', 'sources': ['MiguMusicClient']*2})
        assert {t['source_id'] for t in only['rows']} == {'MiguMusicClient'}
    print('PASS',len(sources),'phone/desktop IDs, incremental results, redaction and single-catalogue mode')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=str(Path(tmp)/'data'), ATTUNE_DOWNLOAD_DIR=str(Path(tmp)/'downloads'))
        check()
