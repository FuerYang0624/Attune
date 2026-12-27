"""Offline: search the same 57 desktop clients through the phone bridge."""
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from threading import Event
from unittest.mock import patch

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
