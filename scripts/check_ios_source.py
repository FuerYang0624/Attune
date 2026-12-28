"""Offline contract checks for the iOS install source. No real signing keys."""
import copy
import hashlib
import json
import plistlib
import tempfile
import unittest
import zipfile
from pathlib import Path

from ios_source import HOME, IPA, OUTPUT, ROOT, make_source


class SourceTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.ipa = Path(folder.name) / IPA
        self.info = {
            "CFBundleIdentifier": "io.github.fueryang0624.attune",
            "CFBundleShortVersionString": "4.3.6", "CFBundleVersion": "40306",
            "MinimumOSVersion": "15.4", "CFBundleDisplayName": "知音", "CFBundleExecutable": "App",
            "NSCameraUsageDescription": "A", "NSPhotoLibraryUsageDescription": "B",
            "NSLocalNetworkUsageDescription": "C",
        }
        url = f"{HOME}/releases/download/v4.3.6/{IPA}"
        self.manifest = dict(version="4.3.6", tag="v4.3.6", notes="Note", ios_unsigned_url=url)
        self.asset = dict(name=IPA, state="uploaded", browser_download_url=url)
        self.release = dict(tag_name="v4.3.6", draft=False, prerelease=False,
                            published_at="2026-12-28T06:05:13Z", assets=[self.asset])
        self.repack()

    def repack(self):
        with zipfile.ZipFile(self.ipa, "w") as z:
            z.writestr("Payload/Attune.app/Info.plist", plistlib.dumps(self.info))
            z.writestr("Payload/Attune.app/App", b"test")
            z.writestr("Payload/Attune.app/public/app.js", b"test")
        self.asset.update(size=self.ipa.stat().st_size,
                          digest="sha256:" + hashlib.sha256(self.ipa.read_bytes()).hexdigest())

    def test_current_and_legacy_fields(self):
        app = make_source(self.manifest, self.release, self.ipa)["apps"][0]
        version, = app["versions"]
        self.assertEqual(app["appPermissions"]["privacy"]["NSLocalNetworkUsageDescription"], "C")
        self.assertEqual(version["minOSVersion"], "15.4")
        self.assertEqual(version["buildVersion"], "40306")
        for field in ["size", "version", "downloadURL"]:
            self.assertEqual(app[field], version[field])
        self.assertEqual("sha256:" + version["sha256"], self.asset["digest"])

    def test_reject_non_release_and_wrong_downloads(self):
        for field, bad in [("draft", True), ("prerelease", True), ("tag_name", "v4.2.0"),
                           ("published_at", None), ("assets", []), ("assets", [self.asset, self.asset])]:
            with self.subTest(field=field), self.assertRaises(ValueError):
                make_source(self.manifest, {**self.release, field: bad}, self.ipa)
        for field, bad in [("name", "Attune-Android.apk"), ("state", "starter"), ("size", 1),
                           ("browser_download_url", "https://invalid.example/app.ipa"), ("digest", "sha256:" + "0" * 64)]:
            candidate = copy.deepcopy(self.release)
            candidate["assets"][0][field] = bad
            with self.subTest(field=field), self.assertRaises(ValueError):
                make_source(self.manifest, candidate, self.ipa)

    def test_reject_changed_identity_version_or_permissions(self):
        for field in ["CFBundleIdentifier", "CFBundleShortVersionString", "NSMicrophoneUsageDescription"]:
            previous = self.info.copy()
            self.info[field] = "changed"
            self.repack()
            with self.subTest(field=field), self.assertRaises(ValueError):
                make_source(self.manifest, self.release, self.ipa)
            self.info = previous

    def test_public_source_links(self):
        source = json.loads(OUTPUT.read_bytes())
        app, = source["apps"]
        current = app["versions"][0]
        self.assertEqual(app["bundleIdentifier"], json.loads((ROOT / "mobile/capacitor.config.json").read_bytes())["appId"])
        self.assertEqual(current["downloadURL"], f"{HOME}/releases/download/v{current['version']}/{IPA}")
        self.assertRegex(current["sha256"], r"^[0-9a-f]{64}$")
        self.assertIn(source["sourceURL"], (ROOT / "mobile/IOS.md").read_text(encoding="utf-8"))
        self.assertTrue((ROOT / "mobile/ios-source.png").read_bytes().startswith(b"\x89PNG\r\n\x1a\n"))


if __name__ == "__main__":
    unittest.main()
