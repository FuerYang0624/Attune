#!/usr/bin/env bash
# ============================================================================
# Lyra (天琴) — Linux Standalone Package Builder (x86_64 / arm64)
# ============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$REPO_ROOT"

python3 -m pip install --upgrade pip
python3 -m pip install -r requirements.txt pyinstaller

pyinstaller --noconfirm --clean \
  --name "Lyra" \
  --add-data "lyra/web:lyra/web" \
  --collect-all "musicdl" \
  --collect-all "curl_cffi" \
  --collect-data "certifi" \
  --collect-data "fake_useragent" \
  --collect-data "puremagic" \
  --collect-submodules "lyra" \
  --hidden-import "tinytag" \
  --exclude-module "lyra.vocal_ai" \
  --exclude-module "onnxruntime" \
  --exclude-module "scipy" \
  --exclude-module "numpy" \
  desktop/cross_platform/lyra_desktop.py

mkdir -p dist_release
tar -czf "dist_release/Lyra-Linux-$(uname -m).tar.gz" -C dist Lyra
echo "Built dist_release/Lyra-Linux-$(uname -m).tar.gz successfully!"
