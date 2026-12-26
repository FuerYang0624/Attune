"""Offline regression for macOS volume prompts. Run with .venv/bin/python scripts/check_volume_access.py."""
import json
import os
import sys
import tempfile
import wave
from contextlib import ExitStack
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.dont_write_bytecode = True

NAS = '/Volumes/AttuneMock/AttuneMusic'
attempts = []


def guard(operation, path):
    if not isinstance(path, (str, bytes, os.PathLike)):
        return
    path = os.path.normpath(os.fsdecode(path))
    if path == '/Volumes' or path.startswith('/Volumes/'):
        # isdir() and exists() swallow PermissionError, so keep a separate record.
        attempts.append((operation, path))
        raise PermissionError(path)


def audit(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('Network access forbidden')
    if event in ('open', 'os.listdir', 'os.scandir', 'os.walk', 'os.mkdir', 'os.remove', 'os.rmdir'):
        guard(event, args[0])
    if event == 'os.rename':
        for path in args[:2]:
            guard(event, path)
    if event == 'subprocess.Popen' and '/Volumes' in str(args[1]):
        attempts.append((event, args[0]))
        raise PermissionError('External volume command blocked')


def guarded(func):
    def call(path, *args, **kwargs):
        guard(func.__name__, path)
        return func(path, *args, **kwargs)
    return call


def check(downloads):
    from attune import discovery, server, vocal_ai
    assert not attempts, ('import', attempts)
    assert server.SETTINGS.get_configured_download_dir() == NAS
    client = server.app.test_client()
    failures = {}

    def get(url):
        response = client.get(url)
        if attempts:
            failures[url] = attempts.copy()
            attempts.clear()
        assert response.status_code == 200, (url, response.data)
        return response.get_json()

    with (patch.object(sys, 'platform', 'darwin'),
          patch.object(server.CHARTS, 'get_charts', return_value={}),
          patch.object(discovery, '_fetch_artist_studio_catalog', return_value=[]),
          patch.object(vocal_ai, 'runtime_capabilities', return_value={})):
        for url in ('/api/bootstrap', '/api/stats', '/api/daily',
                    '/api/charts?category=personalized', '/api/report'):
            get(url)
        # The storage picker may read mount names from the local parent, never the shares.
        listdir = os.listdir
        with patch.object(os, 'listdir', lambda p: ['AttuneMock', 'OtherNAS'] if p == '/Volumes' else listdir(p)):
            info = get('/api/downloads/dir')
        assert info['configured_dir'] == NAS and info['volume_deferred']
        assert NAS in [item['path'] for item in info['candidates']]
        server.USER_COMMENTS.add_comment('Sample', 'Artist', 'Fixture')
        items = get('/api/comments/user/all')['items']
        assert items[0]['playable_track']['song_name'] == 'Sample'

        # A user-requested scan must still find real local files and ignore sidecars.
        downloads.mkdir(exist_ok=True)
        with wave.open(str(downloads / 'Sample - Artist.wav'), 'wb') as audio:
            audio.setparams((1, 2, 16000, 0, 'NONE', 'not compressed'))
            audio.writeframes(bytes(32000))
        stub = downloads / '._Sample - Artist.wav'
        stub.write_bytes(bytes(4096))
        # Route only the explicit mock scan to our fixture. All passive lookups
        # must use its in-memory snapshot, including when the share goes offline.
        realpath = os.path.realpath
        with (patch.object(server, 'get_active_download_dir', return_value=NAS),
              patch.object(os.path, 'realpath', lambda p: str(downloads) if p == NAS else realpath(p))):
            assert len(server._scan_local_downloads()) == 1
        assert get('/api/stats')['local_count'] == 1
        assert get('/api/bootstrap')['local_keys']
        with patch.object(server.SETTINGS, 'get_configured_download_dir', return_value='/Volumes/OtherNAS'):
            assert get('/api/stats')['local_scan_pending']
            assert get('/api/stats')['local_count'] == 0
        response = client.post('/api/downloads/dir', json={'dir': str(downloads), 'migrate_mode': 'none'})
        assert response.get_json()['ok'] and not attempts, attempts
        assert get('/api/stats')['local_count'] == 1
        tracks = get('/api/downloads/local')['tracks']
        assert [t['local_path'] for t in tracks] == ['Sample - Artist.wav']
        assert stub.is_file()
        assert not failures, failures
    print('PASS background requests avoid network volumes and explicit local scanning still works')


if __name__ == '__main__':
    sys.addaudithook(audit)
    with tempfile.TemporaryDirectory() as tmp, ExitStack() as stack:
        data, downloads = Path(tmp) / 'data', Path(tmp) / 'downloads'
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=str(data), ATTUNE_DOWNLOAD_DIR=str(downloads),
                          MUSICDL_ACCESS_KEY='')
        stack.callback(os.chdir, os.getcwd())
        os.chdir(tmp)
        data.mkdir()
        (data / 'settings.json').write_text(json.dumps({'download_dir': NAS}), encoding='utf-8')
        # CPython does not emit audit events for stat or its relatives.
        for name in ('stat', 'lstat', 'statvfs', 'readlink', 'access'):
            if hasattr(os, name):
                stack.enter_context(patch.object(os, name, guarded(getattr(os, name))))
        check(downloads)
