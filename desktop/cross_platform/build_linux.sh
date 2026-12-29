#!/usr/bin/env bash
# ============================================================================
# Attune (知音) — Linux Standalone Package Builder (x86_64 / arm64)
# ============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$REPO_ROOT"

python3 -m pip install --upgrade pip
python3 -m pip install -r requirements.txt "pyinstaller>=6.10,<7" "pywebview[pyside6]>=6.2.1,<7" "PySide6>=6.7,<6.10"

WEB_STAGE="$(python3 desktop/stage_web.py)"
python3 -m PyInstaller --noconfirm --clean \
  --name "Attune" \
  --paths "$REPO_ROOT" \
  --hidden-import "webview.platforms.qt" \
  --hidden-import "PySide6.QtWebEngineWidgets" \
  --hidden-import "PySide6.QtWebChannel" \
  --collect-data "webview" \
  --hidden-import "attune.server" \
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
  desktop/cross_platform/attune_desktop.py

# Keep the checkout off the runtime import path during the release check.
(
  sandbox="$(mktemp -d)"
  trap 'rm -rf "$sandbox"' EXIT
  cd "$sandbox"
  unset PYTHONPATH
  "$REPO_ROOT/dist/Attune/Attune" --smoke-test
  if [[ -n "${GITHUB_ACTIONS:-}" ]]; then
    timeout 90s "$REPO_ROOT/dist/Attune/Attune" --smoke-catalogue
  fi
  if [[ -n "${GITHUB_ACTIONS:-}" ]] || command -v xvfb-run >/dev/null; then
    timeout 165s xvfb-run -a "$REPO_ROOT/dist/Attune/Attune" --smoke-player
  else
    "$REPO_ROOT/dist/Attune/Attune" --smoke-player
  fi
)

mkdir -p dist_release
tar -czf "dist_release/Attune-Linux-$(uname -m).tar.gz" -C dist Attune
echo "Built dist_release/Attune-Linux-$(uname -m).tar.gz successfully!"
