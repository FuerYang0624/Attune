"""Offline updater state and worker tests. No real installs, shell commands or restarts."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
import hashlib
import io
import os
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import threading
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch
import zipfile

import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.dont_write_bytecode = True
VERSION = '87.0.1'
PART = b'fixture.' * 12500
BODY = PART * 3
DIGEST = hashlib.sha256(BODY).hexdigest()
FILES = {'darwin': 'macOS-arm64.dmg', 'win32': 'Windows-x64.zip', 'linux': 'Linux-x86_64.tar.gz'}


def urls(platform):
    return [f'https://github.com/FuerYang0624/Attune/releases/download/v{VERSION}/Attune-{FILES[platform]}']


@contextmanager
def response(chunks, length=None):
    headers = {} if length is None else {'Content-Length': str(length)}
    yield SimpleNamespace(status_code=200, headers=headers, iter_content=lambda chunk_size: iter(chunks))


def offline(event, args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto', 'subprocess.Popen',
                 'os.system', 'os.startfile', 'os.exec', 'os.posix_spawn'):
        raise AssertionError('Unexpected external operation: ' + event)


class WorkerTests(unittest.TestCase):
    def replace(self, obj, attr, **kwargs):
        cm = patch.object(obj, attr, **kwargs)
        result = cm.start()
        self.addCleanup(cm.stop)
        return result

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        env = patch.dict(os.environ, HOME=tmp.name, USERPROFILE=tmp.name,
                         ATTUNE_DATA_DIR=tmp.name, ATTUNE_DOWNLOAD_DIR=tmp.name,
                         SystemRoot=tmp.name, MUSICDL_ACCESS_KEY='')
        env.start()
        self.addCleanup(env.stop)
        from attune import macos_signing, server
        self.app = server
        self.signing = macos_signing
        self.replace(server, '_UPDATE_JOB', new=dict(server._UPDATE_JOB))
        server._set_update_job('idle', version='')
        self.replace(macos_signing, 'release_digest', return_value=DIGEST)
        self.replace(server, '_prioritize_update_route', return_value=None)
        self.stream = self.replace(server, '_update_stream')
        self.timer, self.worker = Mock(), Mock()
        self.replace(server, 'threading', new=SimpleNamespace(Timer=self.timer, Thread=self.worker))
        self.exit = self.replace(os, '_exit')
        self.popen, self.run = Mock(), Mock()
        self.replace(server, 'subprocess', new=SimpleNamespace(
            Popen=self.popen, run=self.run, DEVNULL=subprocess.DEVNULL, TimeoutExpired=subprocess.TimeoutExpired))
        self.target = self.root / '知音 旧版.exe'
        self.target.write_bytes(b'original')
        self.platform = SimpleNamespace(platform='win32', frozen=True, executable=str(self.target))
        self.replace(server, 'sys', new=self.platform)
        self.replace(server, '_detect_macos_app_target', return_value=str(self.root / 'Attune.app'))
        self.swap = self.replace(macos_signing, 'replace_app')

    def status(self):
        return self.app.app.test_client().get('/api/update/status').get_json()['job']

    def fetch(self, dest):
        return self.app._download_update_archive(urls('win32'), dest, VERSION)

    def test_actual_bytes_and_speed_with_or_without_length(self):
        # Half a second per non-empty block, with no sleeping or system clock changes.
        ticks = iter(i / 2 for i in range(20))
        self.replace(self.app, 'time', new=SimpleNamespace(monotonic=lambda: next(ticks)))
        for total in (len(BODY), None):
            with self.subTest(total=total):
                readings = []

                def chunks():
                    yield b''
                    for _ in range(3):
                        yield PART
                        readings.append(self.status())

                self.stream.side_effect = [response(chunks(), total)]
                dest = self.root / str(total)
                self.assertEqual(self.fetch(dest), (True, ''))
                self.assertEqual(dest.read_bytes(), BODY)
                self.assertEqual([r['received_bytes'] for r in readings], [100000, 200000, 300000])
                self.assertTrue(all(r['speed_bps'] == 200000 and r['total_bytes'] == (total or 0)
                                    and r['phase'] == 'downloading' for r in readings))
                progress = [r['progress'] for r in readings]
                if total:
                    self.assertTrue(0 < progress[0] < progress[1] < progress[2] < 100)
                else:
                    self.assertEqual(len(set(progress)), 1, 'unknown length must not invent a percentage')
                final = self.status()
                self.assertEqual(final['phase'], 'verifying')
                self.assertEqual((final['received_bytes'], final['total_bytes'], final['speed_bps']),
                                 (len(BODY), len(BODY), 0))

    def test_interruption_and_truncation_restart_each_route(self):
        starts = []
        dest = self.root / 'payload'
        ticks = iter(range(10))
        self.replace(self.app, 'time', new=SimpleNamespace(monotonic=lambda: next(ticks)))

        def broken():
            yield PART
            self.assertEqual(self.status()['received_bytes'], len(PART))
            self.assertGreater(self.status()['speed_bps'], 0)
            raise requests.ConnectionError('interrupted')

        def connect(url):
            starts.append(self.status())
            self.assertFalse(dest.exists())
            self.assertFalse(Path(str(dest) + '.part').exists())
            chunks = [broken(), [PART], [BODY]][len(starts) - 1]
            return response(chunks, len(BODY))

        self.stream.side_effect = connect
        self.assertEqual(self.fetch(dest), (True, ''))
        self.assertEqual(dest.read_bytes(), BODY)
        self.assertEqual([r['route_index'] for r in starts], [1, 2, 3])
        for job in starts:
            self.assertEqual(job['route_count'], 3)
            self.assertEqual(job['phase'], 'routing')
            self.assertEqual((job['received_bytes'], job['total_bytes'], job['speed_bps']), (0, 0, 0))

    def test_bad_response_header_is_not_exposed(self):
        self.stream.side_effect = lambda url: response([BODY], 'invalid-private-header')
        ok, reason = self.fetch(self.root / 'bad')
        self.assertFalse(ok)
        self.assertNotIn('invalid-private-header', reason)

    def test_only_one_worker_reserved_and_retry_after_error(self):
        post_path = '/api/update/install'
        barrier = threading.Barrier(4, timeout=5)

        def submit(_):
            client = self.app.app.test_client()
            barrier.wait()
            return client.post(post_path, json={'version': VERSION}).get_json()

        with ThreadPoolExecutor(max_workers=4) as pool:
            responses = list(pool.map(submit, range(4)))
        self.assertTrue(all(r['ok'] and r['job']['phase'] == 'preparing' for r in responses))
        self.worker.assert_called_once()
        self.worker.return_value.start.assert_called_once()
        client = self.app.app.test_client()
        for state in ('downloading', 'installing', 'restarting'):
            self.app._set_update_job(state, 70, received_bytes=500, total_bytes=800, route_index=2)
            same = client.post(post_path, json={'version': '87.0.2'}).get_json()['job']
            self.assertEqual((same['version'], same['state']), (VERSION, state))
        self.worker.assert_called_once()
        self.app._set_update_job('error')
        self.worker.return_value.start.side_effect = [RuntimeError('unavailable'), None]
        self.assertEqual(client.post(post_path, json={'version': VERSION}).status_code, 503)
        self.assertEqual(self.status()['state'], 'error')
        retry = client.post(post_path, json={'version': VERSION}).get_json()['job']
        self.assertEqual(retry['phase'], 'preparing')
        self.assertEqual((retry['received_bytes'], retry['total_bytes'], retry['route_index']), (0, 0, 0))

    def test_bad_digest_never_installs_on_any_platform(self):
        self.stream.side_effect = lambda url: response([BODY[:-1] + b'!'], len(BODY))
        extract = self.replace(self.app, '_stage_windows_exe')
        for platform, worker in [('win32', self.app._run_windows_self_update),
                                 ('linux', self.app._run_linux_self_update),
                                 ('darwin', self.app._run_macos_self_update)]:
            with self.subTest(platform=platform):
                self.platform.platform = platform
                self.stream.reset_mock()
                worker(urls(platform), VERSION)
                self.assertEqual(self.stream.call_count, 3)
                self.assertEqual(self.status()['state'], 'error')
                self.assertIn('摘要', self.status()['message'])
                self.assertEqual(self.target.read_bytes(), b'original')
                self.assertFalse(list(self.root.rglob('*.part')))
                for guarded in (extract, self.run, self.swap, self.popen, self.timer, self.exit):
                    guarded.assert_not_called()

    def test_mac_rejected_identity_stops_before_swap_and_restart(self):
        self.platform.platform = 'darwin'
        self.stream.side_effect = lambda url: response([BODY])
        self.replace(self.signing, 'check_layout')
        prepare = self.replace(self.signing, 'prepare_update', side_effect=ValueError('应用身份不匹配'))
        self.app._run_macos_self_update(urls('darwin'), VERSION)
        prepare.assert_called_once()
        self.assertEqual(self.status()['state'], 'error')
        self.assertEqual(self.run.call_args.args[0][1], 'detach')
        for guarded in (self.swap, self.popen, self.timer, self.exit):
            guarded.assert_not_called()

    def test_mac_restart_is_scoped_to_the_launching_host(self):
        self.platform.platform = 'darwin'
        self.replace(self.app, '_install_macos_release', return_value=str(self.root / 'Attune.app'))
        with patch.dict(os.environ, ATTUNE_MAC_UPDATE_HOST='-1'):
            self.app._run_macos_self_update(urls('darwin'), VERSION)
        self.assertEqual(self.status()['state'], 'ready')
        self.timer.assert_not_called()
        with patch.dict(os.environ, ATTUNE_MAC_UPDATE_HOST=str(os.getppid())):
            self.app._run_macos_self_update(urls('darwin'), VERSION)
        self.assertEqual(self.status()['state'], 'restarting')
        self.timer.return_value.start.assert_called_once()
        self.timer.call_args.args[1]()
        self.exit.assert_called_once_with(42)
        self.popen.assert_not_called()

    def test_linux_exits_only_if_the_new_process_stays_up(self):
        def download(_, path, version):
            with tarfile.open(path, 'w:gz') as archive:
                entry = tarfile.TarInfo('Attune/Attune')
                entry.mode = 0o755
                entry.size = 7
                archive.addfile(entry, io.BytesIO(b'fixture'))
            return True, ''

        self.platform.platform = 'linux'
        self.replace(self.app, '_download_update_archive', side_effect=download)
        # Immediate exit of the child must leave the current app running.
        self.popen.return_value.wait.return_value = 1
        self.app._run_linux_self_update(urls('linux'), VERSION)
        self.assertEqual(self.status()['state'], 'ready')
        self.timer.assert_not_called()
        self.assertEqual(self.popen.call_args.args[0][0], 'xdg-open')
        self.popen.return_value.wait.side_effect = subprocess.TimeoutExpired('test', 1)
        with patch.dict(os.environ, LD_LIBRARY_PATH='old-app', LD_LIBRARY_PATH_ORIG='system', PORT='5057'):
            self.app._run_linux_self_update(urls('linux'), VERSION)
        self.assertEqual(self.status()['state'], 'restarting')
        env = self.popen.call_args.kwargs['env']
        self.assertEqual(env['PYINSTALLER_RESET_ENVIRONMENT'], '1')
        self.assertEqual(env['LD_LIBRARY_PATH'], 'system')
        self.assertEqual(env['ATTUNE_LINUX_UPDATE_PARENT'], str(os.getpid()))
        self.assertEqual(env['PORT'], '5057')
        self.timer.return_value.start.assert_called_once()
        self.timer.call_args.args[1]()
        self.exit.assert_called_once_with(0)

    def test_linux_restart_reuses_webview_origin_after_parent_exits(self):
        from desktop.cross_platform import attune_desktop as launcher

        self.replace(launcher, 'sys', new=SimpleNamespace(platform='linux'))
        self.replace(launcher, 'threading', new=SimpleNamespace(Thread=Mock()))
        self.replace(launcher, 'time', new=Mock(monotonic=Mock(return_value=0)))
        self.replace(os, 'getppid', side_effect=[999, 999, 1])
        sock = self.replace(launcher.socket, 'socket').return_value.__enter__.return_value
        sock.getsockname.return_value = ('127.0.0.1', 5057)

        def healthy(port, timeout):
            self.assertEqual(launcher.time.sleep.call_count, 2)
            self.assertEqual(port, 5057)
            self.assertGreater(timeout, 1, "do not poll an unused port on cold launch")
            return True

        self.replace(launcher, '_wait_for_health', side_effect=healthy)
        with patch.dict(os.environ, HOST='127.0.0.1', PORT='5057', ATTUNE_LINUX_UPDATE_PARENT='999'):
            self.assertEqual(launcher._start_backend(), 'http://127.0.0.1:5057/')
            self.assertNotIn('ATTUNE_LINUX_UPDATE_PARENT', os.environ)
        sock.setsockopt.assert_called_once_with(launcher.socket.SOL_SOCKET, launcher.socket.SO_REUSEADDR, 1)
        sock.bind.assert_called_once_with(('127.0.0.1', 5057))

    def test_mac_detach_timeout_does_not_undo_completed_swap(self):
        self.platform.platform = 'darwin'
        self.stream.side_effect = lambda url: response([BODY])
        self.replace(self.signing, 'check_layout')
        self.replace(self.signing, 'prepare_update')
        self.run.side_effect = [None, None, subprocess.TimeoutExpired('detach', 30)]
        with patch.dict(os.environ, ATTUNE_MAC_UPDATE_HOST='-1'), patch.object(self.app.app.logger, 'warning'):
            self.app._run_macos_self_update(urls('darwin'), VERSION)
        self.swap.assert_called_once()
        self.assertEqual(self.run.call_args.args[0][1], 'detach')
        self.assertEqual(self.status()['state'], 'ready')
        self.timer.assert_not_called()

    def test_windows_hands_off_the_actual_executable_and_waits_for_helper(self):
        def download(_, path, version):
            with zipfile.ZipFile(path, 'w') as archive:
                archive.writestr('Attune.exe', b'MZfixture')
            return True, ''

        self.replace(self.app, '_download_update_archive', side_effect=download)
        self.popen.side_effect = PermissionError('private path')
        self.app._run_windows_self_update(urls('win32'), VERSION)
        self.assertEqual(self.status()['state'], 'error')
        self.assertNotIn('private path', self.status()['message'])
        self.assertFalse(list(self.root.glob('Attune-Update-*')))
        self.timer.assert_not_called()
        self.popen.side_effect = None
        self.app._run_windows_self_update(urls('win32'), VERSION)
        helper = self.popen.call_args
        env = helper.kwargs['env']
        self.assertEqual(env['ATTUNE_RUNNING_EXE'], str(self.target))
        self.assertEqual(Path(env['ATTUNE_STAGED_EXE']).read_bytes(), b'MZfixture')
        self.assertNotIn(str(self.target), helper.args[0][-1])
        self.assertEqual(self.target.read_bytes(), b'original')
        self.assertEqual(self.status()['state'], 'restarting')
        self.timer.return_value.start.assert_called_once()
        self.timer.call_args.args[1]()
        self.exit.assert_called_once_with(0)


if __name__ == '__main__':
    sys.addaudithook(offline)
    unittest.main()
