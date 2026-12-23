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

echo "[1/6] Preparing Attune (知音) minimalist mountain-stream icons & AppIcon.icns..."
if [ ! -f "$MAC_DIR/AppIcon.icns" ] || [ ! -f "$MAC_DIR/icons/attune_zen_ink.png" ]; then
  swift "$MAC_DIR/generate_icons.swift" "$REPO_ROOT"
  iconutil -c icns "$MAC_DIR/Attune.iconset" -o "$MAC_DIR/AppIcon.icns"
  rm -rf "$MAC_DIR/Attune.iconset"
else
  echo "Using curated Attune minimalist icons & AppIcon.icns"
fi

echo "[2/6] Building standalone embedded backend engine (attune-backend) via PyInstaller..."
(
  cd "$REPO_ROOT"
  "$PY_BIN" -m PyInstaller --noconfirm --clean --onedir \
    --name "attune-backend" \
    --distpath "$DIST_DIR" \
    --workpath "$REPO_ROOT/build/pyi_macos" \
    --specpath "$REPO_ROOT/build/pyi_macos" \
    --add-data "$REPO_ROOT/attune/web:attune/web" \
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
swiftc -O -framework Cocoa -framework WebKit -framework MediaPlayer \
  "$MAC_DIR/Attune.swift" -o "$BUILD_APP/Contents/MacOS/Attune"

echo "[4/6] Assembling self-contained app bundle (embedded backend + 9 minimalist Dock icons)..."
cp "$MAC_DIR/Info.plist" "$BUILD_APP/Contents/Info.plist"
cp "$MAC_DIR/AppIcon.icns" "$BUILD_APP/Contents/Resources/AppIcon.icns"
cp "$MAC_DIR/icons/"*.png "$BUILD_APP/Contents/Resources/icons/"
cp -R "$DIST_DIR/attune-backend/"* "$BUILD_APP/Contents/Resources/backend/"

echo "[5/6] Ad-hoc codesigning embedded Mach-O binaries & app bundle..."
find "$BUILD_APP/Contents/Resources/backend" -type f \( -name "*.dylib" -o -name "*.so" -o -name "attune-backend" \) -print0 | \
  xargs -0 -n 1 codesign --force --sign - 2>/dev/null || true
codesign --force --deep --sign - "$BUILD_APP"
codesign --verify --deep --strict "$BUILD_APP"

if [ "${ATTUNE_SKIP_INSTALL:-${LYRA_SKIP_INSTALL:-0}}" != "1" ]; then
  mkdir -p "$(dirname "$INSTALL_APP")"
  rm -rf "$INSTALL_APP" "$HOME/Applications/Lyra.app"
  cp -R "$BUILD_APP" "$INSTALL_APP"
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$INSTALL_APP" || true
  echo "Installed standalone native app -> $INSTALL_APP"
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
