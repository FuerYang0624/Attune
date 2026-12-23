#!/usr/bin/env bash
# ============================================================================
# Lyra (天琴) — macOS Native App (.app) & Distributable DMG Builder
# ============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
MAC_DIR="$REPO_ROOT/desktop/macos"
DIST_DIR="$REPO_ROOT/dist"
APP_NAME="Attune.app"
BUILD_APP="$DIST_DIR/$APP_NAME"
INSTALL_APP="${LYRA_INSTALL_APP:-$HOME/Applications/$APP_NAME}"
DMG_PATH="$DIST_DIR/Lyra-macOS-$(uname -m).dmg"

mkdir -p "$DIST_DIR"
rm -rf "$BUILD_APP"
mkdir -p "$BUILD_APP/Contents/MacOS" "$BUILD_APP/Contents/Resources/icons"

echo "[1/5] Preparing Attune (知音) minimalist mountain-stream icons & AppIcon.icns..."
if [ ! -f "$MAC_DIR/AppIcon.icns" ] || [ ! -f "$MAC_DIR/icons/attune_zen_ink.png" ]; then
  swift "$MAC_DIR/generate_icons.swift" "$REPO_ROOT"
  iconutil -c icns "$MAC_DIR/Lyra.iconset" -o "$MAC_DIR/AppIcon.icns"
  rm -rf "$MAC_DIR/Lyra.iconset"
else
  echo "Using curated Attune minimalist icons & AppIcon.icns"
fi

echo "[2/5] Compiling native Swift 6 binary (+ Cocoa, WebKit, MediaPlayer)..."
swiftc -O -framework Cocoa -framework WebKit -framework MediaPlayer \
  "$MAC_DIR/Lyra.swift" -o "$BUILD_APP/Contents/MacOS/Lyra"

echo "[3/5] Assembling app bundle & 9 unified minimalist mountain-stream Dock icons..."
cp "$MAC_DIR/Info.plist" "$BUILD_APP/Contents/Info.plist"
cp "$MAC_DIR/AppIcon.icns" "$BUILD_APP/Contents/Resources/AppIcon.icns"
cp "$MAC_DIR/icons/"*.png "$BUILD_APP/Contents/Resources/icons/"

echo "[4/5] Ad-hoc codesigning & verifying..."
codesign --force --deep --sign - "$BUILD_APP"
codesign --verify --deep --strict "$BUILD_APP"

if [ "${LYRA_SKIP_INSTALL:-0}" != "1" ]; then
  mkdir -p "$(dirname "$INSTALL_APP")"
  rm -rf "$INSTALL_APP" "$HOME/Applications/Lyra.app"
  cp -R "$BUILD_APP" "$INSTALL_APP"
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$INSTALL_APP" || true
  echo "Installed native app -> $INSTALL_APP"
fi

echo "[5/5] Creating distributable DMG -> $DMG_PATH ..."
DMG_STAGE="$(mktemp -d)"
cp -R "$BUILD_APP" "$DMG_STAGE/$APP_NAME"
ln -s /Applications "$DMG_STAGE/Applications"
rm -f "$DMG_PATH"
hdiutil create -volname "Attune" -srcfolder "$DMG_STAGE" -ov -format UDZO "$DMG_PATH" >/dev/null
rm -rf "$DMG_STAGE"

ls -lh "$BUILD_APP/Contents/MacOS/Lyra" "$DMG_PATH"
echo "MACOS_BUILD_SUCCESS"
