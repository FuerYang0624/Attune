"""Offline desktop release validation. Never launch an installer."""
import os
import io
import sys
import tarfile
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto'):
        raise AssertionError('Network access in offline release test')


def check():
    from attune import server
    client = server.app.test_client()
    remote = {'REMOTE_ADDR': '192.0.2.15'}
    url = 'https://untrusted.invalid/installer'
    version = '87.0.1'
    manifest = dict(version=version, release_url=url, windows_urls=[url], macos_urls=[url], linux_urls=[url])
    response = SimpleNamespace(headers={}, status_code=200, json=lambda: manifest)
    base = 'https://github.com/FuerYang0624/Attune/releases/'
    with patch.object(server.requests, 'get', return_value=response):
        for platform, package in [('darwin', 'macOS-arm64.dmg'), ('linux', 'Linux-x86_64.tar.gz'), ('win32', 'Windows-x64.zip')]:
            with patch.object(server, 'sys', SimpleNamespace(platform=platform, frozen=True)):
                data = client.get('/api/check-update').get_json()
                assert data['can_auto_install'] and data['has_update']
                assert data['release_url'] == f'{base}tag/v{version}'
                direct = f'{base}download/v{version}/Attune-{package}'
                assert data['download_urls'][0] == direct
                assert data['download_url'] == (direct[:-4]+'.exe' if platform == 'win32' else direct)
                assert url not in str(data)
                assert not client.get('/api/check-update', environ_overrides=remote).get_json()['can_auto_install']
                with patch.object(server.threading, 'Thread') as worker:
                    path = '/api/update/install'
                    assert not client.post(path, json={'urls': [url], 'version': version}).get_json()['ok']
                    assert client.post(path, json={'version': version}, environ_overrides=remote).status_code == 403
                    assert client.post(path, json={'version': server.__version__}).status_code == 400
                    worker.assert_not_called()
        with patch.object(server, 'sys', SimpleNamespace(platform='darwin', frozen=False)):
            data = client.get('/api/check-update').get_json()
            assert data['has_update'] and not data['can_auto_install']
            with patch.object(server.threading, 'Thread') as worker:
                assert client.post('/api/update/install', json={'version': version}).status_code == 400
                worker.assert_not_called()
        manifest.update(version='87.0.1-beta', tag_name='v87.0.1', prerelease=True)
        assert not client.get('/api/check-update').get_json()['has_update']
    # The branch may advance before the Actions build publishes all binaries.
    manifest.update(version='88.0.0', prerelease=False)
    stable = dict(tag_name='v87.0.1', assets=[{'name': 'Attune-Windows-x64.zip'}])
    def fetch_release(url, **kwargs):
        if 'api.github.com/' in url:
            return SimpleNamespace(headers={}, status_code=200, json=lambda: stable)
        return response
    with patch.object(server.requests, 'get', side_effect=fetch_release), patch.object(server, 'sys', SimpleNamespace(platform='win32')):
        assert client.get('/api/check-update').get_json()['latest_version'] == '87.0.1'
        manifest.update(version='87.0.1', notes='简短版本说明')
        stable.update(body='## Details')
        assert client.get('/api/check-update').get_json()['notes'] == '简短版本说明'
        stable['assets'].clear()
        assert not client.get('/api/check-update').get_json()['has_update']
    folder = Path.home() / 'Downloads'
    first = folder / f'Attune-v{version}-Linux'
    first.mkdir(parents=True)
    (first / 'keep').write_text('unchanged')
    def fake_download(items, path, tag):
        with tarfile.open(path, 'w:gz') as archive:
            item = tarfile.TarInfo(items[0])
            item.mode, item.size = 0o755, 4
            archive.addfile(item, io.BytesIO(b'test'))
        return True, ''
    with patch.object(server, '_download_update_archive', side_effect=fake_download), \
         patch.object(server.subprocess, 'Popen') as open_folder:
        for invalid in ['../../escape', 'Attune/README']:
            server._run_linux_self_update([invalid], version)
            assert server._UPDATE_JOB['state'] == 'error'
        open_folder.assert_not_called()
        server._run_linux_self_update(['Attune/Attune'], version)
        assert server._UPDATE_JOB['state'] == 'ready'
        open_folder.assert_called_once()
        assert (first / 'keep').read_text() == 'unchanged'
        second = folder / (first.name + ' (1)')
        assert (second / 'Attune').read_bytes() == b'test'
        assert set(folder.iterdir()) == {first, second}
    print('PASS: Linux preserves previous downloads and rejects malformed archives')
    print('PASS: desktop official URLs, private installation, prerelease filtering, no downgrade')


if __name__ == '__main__':
    sys.addaudithook(offline)
    with tempfile.TemporaryDirectory() as tmp:
        os.environ.update(HOME=tmp, ATTUNE_DATA_DIR=tmp, ATTUNE_DOWNLOAD_DIR=str(Path(tmp) / 'downloads'))
        check()
