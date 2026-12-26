"""Offline GitHub release and DMG integrity tests. No installer or keychain access."""
import hashlib
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.dont_write_bytecode = True

VERSION = '87.0.1'
TAG = f'v{VERSION}'
REPO = 'FuerYang0624/Attune'
API = f'https://api.github.com/repos/{REPO}/releases/tags/{TAG}'
NAME = 'Attune-macOS-arm64.dmg'
URL = f'https://github.com/{REPO}/releases/download/{TAG}/{NAME}'
CONTENTS = b'Attune offline fixture\x00' * 50000
DIGEST = hashlib.sha256(CONTENTS).hexdigest()
ASSET = dict(name=NAME, state='uploaded', browser_download_url=URL, digest='sha256:' + DIGEST)


def offline(event, _args):
    if event in ('socket.connect', 'socket.getaddrinfo', 'socket.sendto', 'subprocess.Popen', 'os.system'):
        raise AssertionError(f'Unexpected external access during offline test: {event}')


class ReleaseDigestTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name) / NAME
        env = patch.dict(os.environ, dict(HOME=tmp.name, ATTUNE_DATA_DIR=tmp.name,
                                         ATTUNE_DOWNLOAD_DIR=tmp.name), clear=True)
        env.start()
        self.addCleanup(env.stop)
        self.response = Mock(status_code=200)
        self.release = dict(tag_name=TAG, draft=False, prerelease=False, assets=[ASSET.copy()])
        self.response.json.return_value = self.release
        network = patch('requests.get', return_value=self.response)
        self.get = network.start()
        self.addCleanup(network.stop)
        from attune import macos_signing
        self.signing = macos_signing

    def test_exact_release_and_download(self):
        # A real release contains several platforms. Don't simply pick the first asset.
        self.release['assets'].insert(0, dict(ASSET, name='Attune-Android.apk',
                                              browser_download_url=URL.replace(NAME, 'Attune-Android.apk'),
                                              digest='sha256:' + '0' * 64))
        digest = self.signing.release_digest(VERSION)
        self.assertEqual(digest, DIGEST)
        self.get.assert_called_once()
        self.assertEqual(self.get.call_args.args[0], API)
        self.assertIs(self.get.call_args.kwargs.get('allow_redirects'), False)
        self.path.write_bytes(CONTENTS)
        self.signing.verify_download(self.path, digest)
        # Same length, one damaged byte near the end of the file.
        self.path.write_bytes(CONTENTS[:-1] + b'!')
        with self.assertRaises(ValueError):
            self.signing.verify_download(self.path, digest)

    def test_different_signer_is_not_silently_overwritten(self):
        signing = self.signing
        old, new = Path('installed.app'), Path('candidate.app')
        # macOS evaluates the old and new designated requirements against each other.
        with patch.object(signing, 'check_layout'), patch.object(signing, 'verify'), \
             patch.object(signing, '_codesign', return_value=''), \
             patch.object(signing, 'requirement', side_effect=['original', None]):
            with self.assertRaises(ValueError):
                signing.check_continuity(old, new)

    def test_reject_unrelated_installed_identity_before_signing(self):
        signing = self.signing
        with patch.object(signing, 'check_layout'), \
             patch.object(signing, 'local_identity', return_value='A' * 40), \
             patch.object(signing, 'verify', side_effect=[None, ValueError('wrong signer')]), \
             patch.object(signing, 'sign') as sign:
            with self.assertRaises(ValueError):
                signing.prepare_update(Path('candidate.app'), Path('installed.app'), VERSION)
            sign.assert_not_called()

    def test_invalid_release(self):
        for change in (dict(tag_name='v87.0.2'), dict(tag_name=VERSION), dict(draft=True),
                       dict(prerelease=True), dict(assets=[]), dict(assets=[ASSET.copy(), ASSET.copy()])):
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.response.json.return_value = dict(self.release, **change)
                self.signing.release_digest(VERSION)

    def test_non_success_status(self):
        for status in (302, 404):
            with self.subTest(status=status), self.assertRaises(ValueError):
                self.response.status_code = status
                self.signing.release_digest(VERSION)

    def test_invalid_asset(self):
        no_digest = ASSET.copy()
        del no_digest['digest']
        for asset in (
            no_digest,
            dict(ASSET, digest=DIGEST),
            dict(ASSET, digest='sha512:' + DIGEST),
            dict(ASSET, digest='sha256:' + DIGEST[:-1]),
            dict(ASSET, digest='sha256:' + DIGEST.upper()),
            dict(ASSET, digest='sha256:' + 'z' * 64),
            dict(ASSET, name='Attune-macOS-x86_64.dmg'),
            dict(ASSET, state='starter'),
            dict(ASSET, browser_download_url=URL.replace('github.com', 'example.invalid')),
            dict(ASSET, browser_download_url=URL.replace(TAG, 'v87.0.2')),
        ):
            with self.subTest(asset=asset), self.assertRaises(ValueError):
                self.release['assets'] = [asset]
                self.signing.release_digest(VERSION)


if __name__ == '__main__':
    sys.addaudithook(offline)
    unittest.main()
