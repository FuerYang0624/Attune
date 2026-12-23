#!/usr/bin/env bash
# ============================================================================
# Attune (知音) — Linux Standalone Package Builder (x86_64 / arm64)
# ============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$REPO_ROOT"

python3 -m pip install --upgrade pip
python3 -m pip install -r requirements.txt pyinstaller

pyinstaller --noconfirm --clean \
  --name "Attune" \
  --add-data "attune/web:attune/web" \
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

mkdir -p dist_release
tar -czf "dist_release/Attune-Linux-$(uname -m).tar.gz" -C dist Attune
echo "Built dist_release/Attune-Linux-$(uname -m).tar.gz successfully!"
