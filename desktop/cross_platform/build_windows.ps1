# ============================================================================
# Attune (知音) — Windows Standalone Executable Builder (PowerShell)
# Usage: pwsh desktop/cross_platform/build_windows.ps1
# ============================================================================
$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path "$PSScriptRoot\..\.."
Set-Location $RepoRoot

python -m pip install --upgrade pip
pip install -r requirements.txt pywebview pyinstaller

pyinstaller --noconfirm --clean --windowed `
  --name "Attune" `
  --icon "desktop/windows/icon.ico" `
  --add-data "attune/web;attune/web" `
  --collect-all "musicdl" `
  --collect-all "curl_cffi" `
  --collect-data "certifi" `
  --collect-data "fake_useragent" `
  --collect-data "puremagic" `
  --collect-submodules "attune" `
  --hidden-import "tinytag" `
  --exclude-module "attune.vocal_ai" `
  --exclude-module "onnxruntime" `
  --exclude-module "scipy" `
  --exclude-module "numpy" `
  desktop/cross_platform/attune_desktop.py

New-Item -ItemType Directory -Force -Path dist_release | Out-Null
Compress-Archive -Path "dist\Attune\*" -DestinationPath "dist_release\Attune-Windows-x64.zip" -Force
Write-Host "Built dist_release\Attune-Windows-x64.zip successfully!"
