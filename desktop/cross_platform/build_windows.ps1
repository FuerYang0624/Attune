# Usage: pwsh desktop/cross_platform/build_windows.ps1
$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path "$PSScriptRoot\..\..").Path
Set-Location -LiteralPath $RepoRoot

python -m pip install -r requirements.txt "pywebview>=6.2.1,<7" "PySide6-Essentials>=6.7,<6.10" pywin32 "pyinstaller>=6.10,<7" "truststore>=0.10.1,<1"
if ($LASTEXITCODE -ne 0) { throw "Dependency installation failed" }

# Give the single EXE a native Windows version, including when downloaded under
# a different filename. The installer checks this before replacing an older copy.
$Version = python -c "from attune import __version__; print(__version__)"
if ($LASTEXITCODE -ne 0 -or $Version -notmatch '^\d+\.\d+\.\d+$') { throw "Invalid Attune version" }
$Parts = ($Version -replace '\.', ',') + ',0'
$BuildDir = (New-Item -ItemType Directory -Force -Path "build\windows").FullName
$VersionFile = Join-Path $BuildDir "attune-version.txt"
@"
VSVersionInfo(
  ffi=FixedFileInfo(filevers=($Parts), prodvers=($Parts), mask=0x3F, flags=0x0,
                    OS=0x40004, fileType=0x1, subtype=0, date=(0,0)),
  kids=[
    StringFileInfo([StringTable('040904B0', [
      StringStruct('FileDescription', 'Attune · 知音'),
      StringStruct('FileVersion', '$Version'),
      StringStruct('OriginalFilename', 'Attune.exe'),
      StringStruct('ProductName', 'Attune'),
      StringStruct('ProductVersion', '$Version')
    ])]),
    VarFileInfo([VarStruct('Translation', [1033,1200])])
  ])
"@ | Set-Content -LiteralPath $VersionFile -Encoding utf8NoBOM

# The entry point lives two levels below the Python package. Runtime sys.path
# changes cannot help PyInstaller's analysis discover attune.server.
$WebStage = python desktop/stage_web.py
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $WebStage)) { throw "Cannot prepare desktop assets" }
python -m PyInstaller --noconfirm --clean --windowed --onefile --noupx `
  --name "Attune" `
  --icon "$RepoRoot\desktop\windows\icon.ico" `
  --version-file "$VersionFile" `
  --paths "$RepoRoot" `
  --add-data "$WebStage;attune/web" `
  --hidden-import "attune.server" `
  --exclude-module "webview.platforms.qt" `
  --hidden-import "win32timezone" `
  --collect-submodules "attune" `
  --collect-data "webview" `
  --collect-all "musicdl" `
  --collect-all "curl_cffi" `
  --collect-all "truststore" `
  --collect-data "certifi" `
  --collect-data "fake_useragent" `
  --collect-data "puremagic" `
  --hidden-import "tinytag" `
  --exclude-module "attune.vocal_ai" `
  --exclude-module "onnxruntime" `
  --exclude-module "scipy" `
  --exclude-module "numpy" `
  desktop/cross_platform/attune_desktop.py
if ($LASTEXITCODE -ne 0) { throw "PyInstaller failed" }

$Release = (New-Item -ItemType Directory -Force -Path "dist_release").FullName
$Exe = Join-Path $Release "Attune-Windows-x64.exe"
$Zip = Join-Path $Release "Attune-Windows-x64.zip"
Copy-Item -LiteralPath "dist\Attune.exe" -Destination $Exe -Force
# Keep the in-app updater and older download links working.
Compress-Archive -LiteralPath "dist\Attune.exe" -DestinationPath $Zip -Force

# Test the actual ZIP entry away from the checkout. The test does not use the
# real desktop, change the user's library, or contact any music service.
$Sandbox = Join-Path ([IO.Path]::GetTempPath()) ("Attune 知音 新用户 " + [guid]::NewGuid())
$PreviousLog = $env:ATTUNE_SMOKE_LOG
$SavedPythonPath, $SavedPythonHome, $SavedPath = $env:PYTHONPATH, $env:PYTHONHOME, $env:PATH
$SavedTemp, $SavedTmp = $env:TEMP, $env:TMP
try {
    # Test a non-ASCII first-run environment without the build machine's
    # Python, Git, FFmpeg or checkout on PATH.
    $env:PYTHONPATH = $null
    $env:PYTHONHOME = $null
    $env:PATH = "$env:SystemRoot\System32;$env:SystemRoot;$env:SystemRoot\System32\Wbem"
    Expand-Archive -LiteralPath $Zip -DestinationPath $Sandbox
    $env:TEMP = $Sandbox
    $env:TMP = $Sandbox
    $Packaged = Join-Path $Sandbox "Attune.exe"
    if ((Get-FileHash -LiteralPath $Packaged).Hash -ne (Get-FileHash -LiteralPath $Exe).Hash) {
        throw "Release EXE and ZIP entry differ"
    }
    $env:ATTUNE_SMOKE_LOG = Join-Path $Sandbox "smoke.log"
    $Proc = Start-Process -FilePath $Packaged -ArgumentList "--smoke-test" -WorkingDirectory $Sandbox -PassThru
    if (-not $Proc.WaitForExit(180000)) {
        $Proc.Kill($true)
        throw "Packaged application timed out"
    }
    $Report = Get-Content -LiteralPath $env:ATTUNE_SMOKE_LOG -Raw
    if ($Proc.ExitCode -ne 0 -or $Report -ne "Attune desktop package smoke test passed") {
        throw "Packaged application failed ($($Proc.ExitCode)): $Report"
    }
    Write-Host "$Report. Built $Exe and $Zip"
    $env:ATTUNE_SMOKE_LOG = Join-Path $Sandbox "webview.log"
    $Player = Start-Process -FilePath $Packaged -ArgumentList "--smoke-player" -WorkingDirectory $Sandbox -PassThru
    if (-not $Player.WaitForExit(175000)) {
        $Player.Kill($true)
        throw "Packaged WebView playback timed out"
    }
    $Playback = Get-Content -LiteralPath $env:ATTUNE_SMOKE_LOG -Raw
    if ($Player.ExitCode -ne 0 -or $Playback -notlike "Attune WebView playback passed*") {
        throw "WebView2 playback failed ($($Player.ExitCode)): $Playback"
    }
    Write-Host $Playback
    if ($env:GITHUB_ACTIONS) {
        # Only public catalogue metadata, separately from offline playback.
        $env:ATTUNE_SMOKE_LOG = Join-Path $Sandbox "public.log"
        $Net = Start-Process -FilePath $Exe -ArgumentList "--smoke-catalogue" -WorkingDirectory $Sandbox -PassThru
        if (-not $Net.WaitForExit(90000)) {
            $Net.Kill($true)
            throw "Catalogue check timed out"
        }
        $Public = Get-Content -LiteralPath $env:ATTUNE_SMOKE_LOG -Raw
        if ($Net.ExitCode -ne 0 -or $Public -notlike "Attune public catalogues*") {
            throw "Packaged catalogue lookup failed ($($Net.ExitCode)): $Public"
        }
        Write-Host $Public
    }
} finally {
    $env:ATTUNE_SMOKE_LOG = $PreviousLog
    $env:PYTHONPATH, $env:PYTHONHOME, $env:PATH = $SavedPythonPath, $SavedPythonHome, $SavedPath
    $env:TEMP, $env:TMP = $SavedTemp, $SavedTmp
    Remove-Item -LiteralPath $Sandbox -Recurse -Force -ErrorAction SilentlyContinue
}
