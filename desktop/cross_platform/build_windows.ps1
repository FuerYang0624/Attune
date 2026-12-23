# ============================================================================
# Lyra (天琴) v2.0.0 — Windows Standalone Executable Builder (PowerShell)
# Usage: pwsh desktop/cross_platform/build_windows.ps1
# ============================================================================
$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path "$PSScriptRoot\..\.."
Set-Location $RepoRoot

python -m pip install --upgrade pip
pip install -r requirements.txt pywebview pyinstaller

pyinstaller --noconfirm --clean --windowed `
  --name "Lyra" `
  --add-data "lyra/web;lyra/web" `
  --add-data "plugins;plugins" `
  --collect-submodules "lyra" `
  --hidden-import "tinytag" `
  desktop/cross_platform/lyra_desktop.py

New-Item -ItemType Directory -Force -Path dist_release | Out-Null
Compress-Archive -Path "dist\Lyra\*" -DestinationPath "dist_release\Lyra-Windows-x64.zip" -Force
Write-Host "Built dist_release\Lyra-Windows-x64.zip successfully!"
