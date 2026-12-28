#!/bin/bash
# Work on a clean checkout. Only copied projects inside a scratch directory
# receive the simulator harness. Neither published artifact contains it.
set -euo pipefail
cd "$(dirname "$0")"
root=$PWD
test ! -e ios || { echo 'Use a clean checkout without an existing mobile/ios project.' >&2; exit 2; }
work=$(mktemp -d "${RUNNER_TEMP:-${TMPDIR:-/tmp}}/attune-ios.XXXXXX")
trap 'rm -rf "$work"' EXIT
export COPYFILE_DISABLE=1
npm ci --no-audit --no-fund
node_modules/.bin/cap add ios --packagemanager SPM
node_modules/.bin/cap sync ios
swift ../desktop/macos/generate_icons.swift .. --ios-assets="$root/ios/App/App/Assets.xcassets"
python3 prepare_ios.py
python3 package_ios.py
unzip -q dist_ios/Attune-iOS-Xcode.zip -d "$work"
project="$work/Attune-iOS-Xcode"
smoke="$root/../scripts/ios_smoke.py"
build_target() {
  local tree="$1" sdk="$2" destination="$3"
  (cd "$tree" && xcodebuild -project App.xcodeproj -scheme App -configuration Release \
    -sdk "$sdk" -destination "$destination" -derivedDataPath "$work/$sdk" \
    CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" build) >"$work/$sdk.log" 2>&1 || {
      grep -iE 'error:|could not resolve|fatal|^failed' "$work/$sdk.log" | head -60 || true
      tail -30 "$work/$sdk.log"
      exit 1
    }
  tail -3 "$work/$sdk.log"
}
echo "Preparing the iPhone + iPad package from the standalone project"
build_target "$project" iphoneos generic/platform=iOS
mkdir "$work/Payload"
cp -R "$work/iphoneos/Build/Products/Release-iphoneos/App.app" "$work/Payload/Attune.app"
python3 "$smoke" verify "$work/Payload/Attune.app"
(cd "$work" && zip -qry "$work/Attune-iOS-Unsigned.ipa" Payload)
mv "$work/Attune-iOS-Unsigned.ipa" dist_ios/
echo "Building the offline simulator tests"
cp -R "$project" "$work/test"
python3 "$smoke" instrument "$work/test"
build_target "$work/test" iphonesimulator 'generic/platform=iOS Simulator'
python3 -u "$smoke" run "$work/iphonesimulator/Build/Products/Release-iphonesimulator/App.app" "$root/dist_ios/qa"
