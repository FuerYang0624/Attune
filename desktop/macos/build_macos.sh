#!/usr/bin/env bash
# ============================================================================
# Attune (知音) — Self-Contained macOS Native App (.app) & Distributable DMG
# Bundles Swift 6 Cocoa/WebKit UI + Standalone PyInstaller Backend Engine!
# Zero Python / source / venv required on any end-user's Mac!
# ============================================================================
set -euo pipefail
unset PYTHONPATH || true

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
MAC_DIR="$REPO_ROOT/desktop/macos"
DIST_DIR="$REPO_ROOT/dist"
APP_NAME="Attune.app"
BUILD_APP="$DIST_DIR/$APP_NAME"
INSTALL_APP="${ATTUNE_INSTALL_APP:-${LYRA_INSTALL_APP:-$HOME/Applications/$APP_NAME}}"
DMG_PATH="$DIST_DIR/Attune-macOS-$(uname -m).dmg"

# Pick project venv Python if present, otherwise system python3 (used on CI runners)
if [ -x "$REPO_ROOT/.venv/bin/python" ]; then
  PY_BIN="$REPO_ROOT/.venv/bin/python"
else
  PY_BIN="$(command -v python3)"
fi

mkdir -p "$DIST_DIR"
rm -rf "$BUILD_APP" "$DIST_DIR/attune-backend"
mkdir -p "$BUILD_APP/Contents/MacOS" "$BUILD_APP/Contents/Resources/icons" "$BUILD_APP/Contents/Resources/backend"

echo "[1/6] Preparing Attune icons..."
if [ ! -f "$MAC_DIR/AppIcon.icns" ] || [ ! -f "$MAC_DIR/icons/attune_moon_ru.png" ]; then
  swift "$MAC_DIR/generate_icons.swift" "$REPO_ROOT"
fi

echo "[2/6] Building standalone embedded backend engine (attune-backend) via PyInstaller..."
(
  cd "$REPO_ROOT"
  # Independent checkouts must not share PyInstaller's mutable binary cache.
  export PYINSTALLER_CONFIG_DIR="${PYINSTALLER_CONFIG_DIR:-$REPO_ROOT/build/pyinstaller-cache}"
  WEB_STAGE="$("$PY_BIN" desktop/stage_web.py)"
  "$PY_BIN" -m PyInstaller --noconfirm --clean --onedir \
    --name "attune-backend" \
    --distpath "$DIST_DIR" \
    --workpath "$REPO_ROOT/build/pyi_macos" \
    --specpath "$REPO_ROOT/build/pyi_macos" \
    --add-data "$WEB_STAGE:attune/web" \
    --collect-all "musicdl" \
    --collect-all "curl_cffi" \
    --collect-data "certifi" \
    --collect-data "fake_useragent" \
    --collect-data "puremagic" \
    --collect-submodules "attune" \
    --hidden-import "tinytag" \
    --exclude-module "attune.vocal_ai" \
    --exclude-module "onnxruntime" \
    --exclude-module "scipy" \
    --exclude-module "numpy" \
    --exclude-module "tkinter" \
    --exclude-module "matplotlib" \
    --exclude-module "torch" \
    --exclude-module "PyQt5" \
    --exclude-module "PySide6" \
    run.py
)

echo "[3/6] Compiling native Swift 6 binary (+ Cocoa, WebKit, MediaPlayer)..."
# Use the minimum required by this package, not the OS of the build machine.
# Precompiled Python wheels may target a newer OS than the Swift sources.
ARCH="$(uname -m)"
MIN_OS="$("$PY_BIN" - "$MAC_DIR/Info.plist" "$DIST_DIR/attune-backend" "$ARCH" <<'PY'
from pathlib import Path
import plistlib, re, subprocess, sys

plist, root, arch = sys.argv[1:]
root = Path(root)
versions = [plistlib.loads(Path(plist).read_bytes())["LSMinimumSystemVersion"]]
binaries = [root / "attune-backend", *(p for p in root.rglob("*") if p.suffix in (".so", ".dylib") and p.is_file())]
output = subprocess.check_output(["otool", "-arch", arch, "-l", *binaries], text=True)
versions.extend(re.findall(r"^\s*minos\s+([0-9.]+)", output, re.MULTILINE))
versions.extend(re.findall(r"cmd LC_VERSION_MIN_MACOSX\s+cmdsize \d+\s+version ([0-9.]+)", output))
print(max(versions, key=lambda v: tuple(map(int, v.split(".")))))
PY
)"
echo "Targeting macOS $MIN_OS on $ARCH"
swiftc -O -target "$ARCH-apple-macosx$MIN_OS" -framework Cocoa -framework WebKit -framework MediaPlayer \
  "$MAC_DIR/Attune.swift" -o "$BUILD_APP/Contents/MacOS/Attune"

echo "[4/6] Assembling self-contained app bundle (embedded backend + Dock icons)..."
cp "$MAC_DIR/Info.plist" "$BUILD_APP/Contents/Info.plist"
plutil -replace LSMinimumSystemVersion -string "$MIN_OS" "$BUILD_APP/Contents/Info.plist"
cp "$MAC_DIR/AppIcon.icns" "$BUILD_APP/Contents/Resources/AppIcon.icns"
cp "$MAC_DIR/icons/"*.png "$BUILD_APP/Contents/Resources/icons/"
cp -R "$DIST_DIR/attune-backend/"* "$BUILD_APP/Contents/Resources/backend/"

echo "[5/6] Signing and checking the native app and embedded backend..."
# PyInstaller signs the bundled libraries. Fail if an embedded signature is invalid.
find "$BUILD_APP/Contents/Resources/backend" -type f \
  \( -name "*.dylib" -o -name "*.so" \) -print0 | \
  xargs -0 -n 32 codesign --verify --strict

if [ "${ATTUNE_SKIP_INSTALL:-${LYRA_SKIP_INSTALL:-0}}" != "1" ]; then
  "$PY_BIN" "$REPO_ROOT/attune/macos_signing.py" "$BUILD_APP" "$INSTALL_APP"
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$INSTALL_APP" || true
  echo "Installed standalone native app -> $INSTALL_APP"
else
  "$PY_BIN" "$REPO_ROOT/attune/macos_signing.py" "$BUILD_APP"
fi

echo "[6/6] Creating distributable self-contained DMG -> $DMG_PATH ..."
DMG_STAGE="$(mktemp -d)"
cp -R "$BUILD_APP" "$DMG_STAGE/$APP_NAME"
ln -s /Applications "$DMG_STAGE/Applications"
rm -f "$DMG_PATH"
hdiutil create -volname "Attune" -srcfolder "$DMG_STAGE" -ov -format UDZO "$DMG_PATH" >/dev/null
rm -rf "$DMG_STAGE"

ls -lh "$BUILD_APP/Contents/MacOS/Attune" "$BUILD_APP/Contents/Resources/backend/attune-backend" "$DMG_PATH"
echo "MACOS_BUILD_SUCCESS"
