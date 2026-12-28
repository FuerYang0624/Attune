"""Apply the mobile version and native capabilities to a generated Capacitor shell."""
import json
from pathlib import Path
import plistlib
import re
import shutil

base = Path(__file__).resolve().parent
project = base / "ios/App"
app = project / "App"
version = json.loads((base / "package.json").read_text())["version"]
major, minor, patch = map(int, version.split("."))
build = major * 10000 + minor * 100 + patch
pbx = project / "App.xcodeproj/project.pbxproj"
text = pbx.read_text()
for field, value in (("MARKETING_VERSION", version), ("CURRENT_PROJECT_VERSION", build)):
    text, n = re.subn(rf"{field} = [^;]+;", f"{field} = {value};", text)
    if not n:
        raise ValueError(f"Missing Xcode setting {field}")
# WKWebView uses native dialogs and modern media controls in this app.
text, count = re.subn(r"IPHONEOS_DEPLOYMENT_TARGET = [^;]+;", "IPHONEOS_DEPLOYMENT_TARGET = 15.4;", text)
if not count:
    raise ValueError("Missing iOS deployment setting")
catalog = (base / "www/icons/catalog.js").read_text().split("window.ATTUNE_ICONS = ", 1)[1]
icons = [row["id"] for row in json.loads(catalog.strip().removesuffix(";"))]
if len(set(icons)) != len(icons) or not all(re.fullmatch(r"attune_moon_[a-z]+", icon) for icon in icons):
    raise ValueError("Invalid icon catalogue")
assets = app / "Assets.xcassets"
if any(not (assets / (name + ".appiconset") / "Contents.json").exists() for name in icons[1:]):
    raise ValueError("Run the iOS asset compiler before prepare_ios.py")
key = "ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES"
text = re.sub(rf"(?m)^\s*{key} = [^;]+;\n", "\n", text)
primary = "ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;"
if primary not in text:
    raise ValueError("Missing AppIcon setting")
pbx.write_text(text.replace(primary, primary + f'\n\t\t\t\t{key} = "{" ".join(icons[1:])}";'))

plist = app / "Info.plist"
data = plistlib.loads(plist.read_bytes())
data.update({
    "NSCameraUsageDescription": "扫描电脑上的二维码以同步曲库。",
    "NSPhotoLibraryUsageDescription": "从相册选取同步二维码。",
    "NSLocalNetworkUsageDescription": "连接同一 Wi-Fi 下的知音电脑端，同步歌单和播放进度。",
    "NSAppTransportSecurity": {"NSAllowsLocalNetworking": True,
                               "NSAllowsArbitraryLoadsInWebContent": True},
    "UIBackgroundModes": ["audio"],
    "UIFileSharingEnabled": True,
    "LSSupportsOpeningDocumentsInPlace": True,
    "CFBundleDisplayName": "知音",
    "AttunePrimaryIcon": icons[0],
    "UIRequiredDeviceCapabilities": ["arm64"],
})
plist.write_bytes(plistlib.dumps(data))
for icon in (app / "Assets.xcassets/AppIcon.appiconset").glob("*.png"):
    shutil.copyfile(base / "www/icon.png", icon)

# The generated AppDelegate is already part of the target. Keep the Android
# AttuneNative bridge separate as it exposes additional Android-only methods.
src = app / "AppDelegate.swift"
marker = "// Attune generated lyrics plugin"
code = src.read_text().split(marker)[0].rstrip()
src.write_text(code + "\n\n" + marker + "\n" + (base / "AttuneLyrics.swift").read_text()
               + "\n" + (base / "IOSLibrary.swift").read_text()
               + "\n" + (base / "IOSAudioPrefix.swift").read_text()
               + "\n" + (base / "IOSAudioCache.swift").read_text())
cfg = app / "capacitor.config.json"
config = json.loads(cfg.read_text())
classes = config.setdefault("packageClassList", [])
if "AttuneLyrics" not in classes:
    classes.append("AttuneLyrics")
cfg.write_text(json.dumps(config, indent=2) + "\n")
