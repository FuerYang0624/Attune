"""Build or check the public AltSource from the exact GitHub release IPA.

Run python3 scripts/ios_source.py --write after publishing a stable release.
Use --ipa FILE to check a local copy against GitHub, never a different build.
No Apple credentials, IPA resigning, or GitHub write permissions are needed.
"""
import argparse
import hashlib
import json
import plistlib
import re
import shutil
import tempfile
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "ios.json"
REPO = "FuerYang0624/Attune"
HOME = f"https://github.com/{REPO}"
RAW = f"https://raw.githubusercontent.com/{REPO}"
IPA = "Attune-iOS-Unsigned.ipa"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def make_source(manifest, release, ipa):
    version = manifest["version"]
    tag = "v" + version
    require(re.fullmatch(r"\d+\.\d+\.\d+", version) and
            tag == manifest["tag"] == release["tag_name"], "Release and version.json differ")
    require(not release["draft"] and not release["prerelease"] and release["published_at"],
            "Only a published stable release can be added")
    assets = [r for r in release["assets"] if r["name"] == IPA]
    require(len(assets) == 1 and assets[0]["state"] == "uploaded", "Missing or ambiguous iOS release asset")
    asset = assets[0]
    url = f"{HOME}/releases/download/{tag}/{IPA}"
    require(url == manifest["ios_unsigned_url"] == asset["browser_download_url"], "Unexpected IPA URL")
    size = ipa.stat().st_size
    require(size == asset["size"] and size > 0, "IPA size mismatch")
    sha = hashlib.sha256()
    with ipa.open("rb") as stream:
        for part in iter(lambda: stream.read(1024 * 1024), b""):
            sha.update(part)
    require("sha256:" + sha.hexdigest() == asset["digest"], "IPA digest mismatch")
    with zipfile.ZipFile(ipa) as package:
        files = package.namelist()
        plists = [f for f in files if re.fullmatch(r"Payload/[^/]+\.app/Info\.plist", f)]
        require(len(plists) == 1 and not any(".appex/" in f for f in files), "Review app and extension permissions")
        info = plistlib.loads(package.read(plists[0]))
        folder = plists[0].removesuffix("Info.plist")
        require(folder + info["CFBundleExecutable"] in files and folder + "public/app.js" in files,
                "Incomplete native application")
        require(package.testzip() is None, "Damaged IPA")
    require(info["CFBundleIdentifier"] == "io.github.fueryang0624.attune" and
            version == info["CFBundleShortVersionString"], "Incorrect app or version")
    permissions = {k: v for k, v in info.items() if k.endswith("UsageDescription")}
    require(set(permissions) == {"NSCameraUsageDescription", "NSPhotoLibraryUsageDescription",
                                 "NSLocalNetworkUsageDescription"} and all(permissions.values()),
            "Review changes to declared privacy permissions before publishing")
    icon = f"{RAW}/{tag}/mobile/www/icons/attune_moon_ru.png"
    build = dict(version=version, buildVersion=info["CFBundleVersion"], date=release["published_at"],
                 localizedDescription=manifest["notes"], downloadURL=url, size=size,
                 sha256=sha.hexdigest(), minOSVersion=info["MinimumOSVersion"])
    app = {
        "name": info["CFBundleDisplayName"], "bundleIdentifier": info["CFBundleIdentifier"],
        "developerName": REPO.split("/")[0], "subtitle": "随身听歌，同步电脑歌单",
        "localizedDescription": "从「文件」导入音乐，整理歌单，查看歌词。同步电脑歌单后，可以关掉电脑独立使用。在线内容需要有权访问的音源。",
        "iconURL": icon, "tintColor": "#17685D", "category": "entertainment",
        "appPermissions": {"entitlements": [], "privacy": permissions},
        "versions": [build],
        # Older clients only decode the top-level version fields.
        "version": version, "versionDate": build["date"], "versionDescription": build["localizedDescription"],
        "downloadURL": url, "size": size,
    }
    return {
        "name": "知音 · Attune", "identifier": "io.github.fueryang0624.attune.source",
        "sourceURL": f"{RAW}/main/ios.json", "iconURL": icon, "website": HOME,
        "subtitle": "知音 iPhone 与 iPad 安装源", "tintColor": app["tintColor"],
        "apps": [app], "news": [],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Update ios.json instead of comparing it")
    parser.add_argument("--ipa", type=Path, help="Use this IPA instead of downloading another copy")
    args = parser.parse_args()
    manifest = json.loads((ROOT / "version.json").read_bytes())
    api = f"https://api.github.com/repos/{REPO}/releases/latest"
    with urllib.request.urlopen(api, timeout=30) as response:
        release = json.load(response)
    with tempfile.TemporaryDirectory() as tmp:
        ipa = args.ipa or Path(tmp) / IPA
        if not args.ipa:
            require(re.fullmatch(r"v\d+\.\d+\.\d+", release["tag_name"]), "Invalid release tag")
            url = f"{HOME}/releases/download/{release['tag_name']}/{IPA}"
            with urllib.request.urlopen(url, timeout=90) as response, ipa.open("wb") as out:
                shutil.copyfileobj(response, out)
        source = make_source(manifest, release, ipa)
    data = json.dumps(source, ensure_ascii=False, indent=2) + "\n"
    if args.write:
        OUTPUT.write_text(data, encoding="utf-8")
    else:
        require(json.loads(OUTPUT.read_bytes()) == source, "ios.json is stale. Re-run with --write")
    print(f"Validated {release['tag_name']} · {source['apps'][0]['versions'][0]['sha256']}")


if __name__ == "__main__":
    main()
