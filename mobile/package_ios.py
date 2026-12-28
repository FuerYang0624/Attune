"""Turn a freshly synced Capacitor SPM app into a relocatable Xcode project.

No user account, generated signing settings, checkout paths or npm tree travel
with this archive. Build the release and simulator from the unpacked result.
"""
import argparse
import hashlib
import json
from pathlib import Path
import plistlib
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
# From https://github.com/ionic-team/capacitor-swift-pm/blob/6.2.4/Package.swift
# Keep in step with package-lock. Binary products include simulator slices.
CAP_VERSION = "6.2.4"
FRAMEWORKS = {
    "Capacitor": "dcc6a2747e768aca9b9e8425b6daa1c8dcce7d6b6f96b3355439234a2b35a8b2",
    "Cordova": "6ce03f4299a0494d420c155d9044fc09d1b98b29cd56ecf5f9fe2fbd856b9bb1",
}
MANIFEST = """// swift-tools-version: 5.9
import PackageDescription
let package = Package(
    name: "CapApp-SPM",
    platforms: [.iOS("15.4")],
    products: [.library(name: "CapApp-SPM", targets: ["CapApp-SPM"])],
    targets: [
        .binaryTarget(name: "Capacitor", path: "Frameworks/Capacitor.xcframework"),
        .binaryTarget(name: "Cordova", path: "Frameworks/Cordova.xcframework"),
        .target(name: "CapApp-SPM", dependencies: ["Capacitor", "Cordova"])
    ]
)
"""


def install_dependencies(base, cache, dest):
    lib = base / "node_modules/@capacitor/ios"
    if json.loads((lib / "package.json").read_text())["version"] != CAP_VERSION:
        raise ValueError("Update pinned Capacitor binaries before changing iOS version")
    cache.mkdir(parents=True, exist_ok=True)
    dest.mkdir()
    for name, checksum in FRAMEWORKS.items():
        product = name + ".xcframework"
        data = cache / (product + ".zip")
        if not data.exists():
            url = f"https://github.com/ionic-team/capacitor-swift-pm/releases/download/{CAP_VERSION}/{data.name}"
            with tempfile.TemporaryDirectory(dir=cache) as tmp:
                incoming = Path(tmp) / data.name
                subprocess.run(["curl", "--fail", "--silent", "--show-error", "--location", "--proto", "=https",
                                "--retry", "3", "--max-time", "120", "--output", str(incoming), url], check=True)
                if checksum != hashlib.sha256(incoming.read_bytes()).hexdigest():
                    raise ValueError("Unexpected download for " + product)
                incoming.replace(data)
        if checksum != hashlib.sha256(data.read_bytes()).hexdigest():
            raise ValueError("Unexpected cached binary for " + product)
        subprocess.run(["unzip", "-q", str(data.resolve()), product + "/*", "-d", str(dest)], check=True)
        info = plistlib.loads((dest / product / "Info.plist").read_bytes())
        slices = {entry.get("SupportedPlatformVariant", "device") for entry in info["AvailableLibraries"]
                  if entry["SupportedPlatform"] == "ios" and "arm64" in entry["SupportedArchitectures"]}
        if not {"device", "simulator"} <= slices:
            raise ValueError("Missing Apple Silicon slice for " + product)
    shutil.copyfile(lib / "LICENSE", dest / "Capacitor-LICENSE.txt")


def package(base, output, cache):
    src = base / "ios/App"
    spec = json.loads((base / "package.json").read_text())
    settings = (src / "App.xcodeproj/project.pbxproj").read_text()
    if "MARKETING_VERSION = " + spec["version"] + ";" not in settings or "CapApp-SPM" not in settings:
        raise RuntimeError("Sync a fresh iOS SPM project and run prepare_ios.py first")
    if "DEVELOPMENT_TEAM =" in settings or "/Users/" in settings:
        raise RuntimeError("Use a clean Xcode project without signing or machine-specific paths")
    output.mkdir(parents=True, exist_ok=True)
    name = "Attune-iOS-Xcode"
    with tempfile.TemporaryDirectory() as work:
        project = Path(work) / name
        (project / "App.xcodeproj").mkdir(parents=True)
        (project / "App.xcodeproj/project.pbxproj").write_text(settings)
        shutil.copytree(src / "App", project / "App", ignore=shutil.ignore_patterns(".DS_Store", "xcuserdata"))
        spm = project / "CapApp-SPM"
        shutil.copytree(src / "CapApp-SPM/Sources", spm / "Sources")
        (spm / "Package.swift").write_text(MANIFEST)
        install_dependencies(base, cache, spm / "Frameworks")
        shutil.copyfile(ROOT.parent / "LICENSE", project / "LICENSE.txt")
        shutil.copyfile(ROOT / "IOS.md", project / "README.md")
        (project / "安装说明.txt").write_text(
            "知音 " + spec["version"] + " · iPhone / iPad\n\n"
            "用 Xcode 15 或更高版本打开 App.xcodeproj，点左侧 App，选择 TARGETS → App → Signing & Capabilities。\n"
            "选择你自己的 Team，勾选 Automatically manage signing。首次安装若标识被占用，请换成你自己的 Bundle Identifier。\n"
            "连接 iPhone 或 iPad，选择设备，按 ⌘R。更新时保持原来的 Team 和 Bundle Identifier。\n"
            "离线工程已包括 Capacitor 和手机页面。Apple 账号登录、设备注册和签名可能需要联网。\n"
            "完整说明见 README.md。\n")
        for path in project.rglob("*"):
            if path.is_symlink() or path.suffix.lower() in {".p8", ".p12", ".mobileprovision", ".key"}:
                raise ValueError("Unexpected file in Xcode archive: " + path.name)
        result = shutil.make_archive(str(output.resolve() / name), "zip", work, name)
        print("Xcode archive", Path(result).name, hashlib.sha256(Path(result).read_bytes()).hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", type=Path, default=ROOT)
    parser.add_argument("--output", type=Path, default=ROOT / "dist_ios")
    parser.add_argument("--cache", type=Path, default=ROOT / "ios/build/framework-cache")
    args = parser.parse_args()
    package(args.base, args.output, args.cache)
