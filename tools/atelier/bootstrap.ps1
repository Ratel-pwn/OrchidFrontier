# Project-scoped toolchain. Run from Windows with Node.js and Python 3.12 x64.
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
function Confirm-ToolExit([string]$Operation) {
    if ($LASTEXITCODE -ne 0) {throw "$Operation failed ($LASTEXITCODE)"}
}
if (!(Test-Path -LiteralPath ".venv/Scripts/python.exe")) {
    python -c "import sys;assert sys.version_info[:2]==(3,12) and sys.maxsize>2**32, 'Use Python 3.12 x64'"
    Confirm-ToolExit "Python"
    python -m venv .venv
    Confirm-ToolExit "Create .venv"
}
& ./.venv/Scripts/python.exe -m pip install --disable-pip-version-check -r tools/actors/requirements.txt
Confirm-ToolExit "Install modelling dependencies"
npm ci
Confirm-ToolExit "npm ci"
$tool = Join-Path $PWD output/toolchain
$base = 'blender-4.5.9-windows-x64'
$binary = Join-Path $tool "$base/blender.exe"
if ($env:BLENDER_BIN) {$binary=$env:BLENDER_BIN}
elseif (!(Test-Path -LiteralPath $binary)) {
    New-Item -ItemType Directory -Path $tool -Force | Out-Null
    $zip=Join-Path $tool 'blender.zip'
    $sha='41DA973B9BF95BB312CBEFF4D1982FEB13259B43C821686B9BAFEA4DFE5477CF'
    if (!(Test-Path -LiteralPath $zip) -or (Get-FileHash -LiteralPath $zip).Hash -ne $sha) {
        curl.exe -fSL --retry 3 --output "$zip.part" "https://download.blender.org/release/Blender4.5/$base.zip"
        Confirm-ToolExit 'Download Blender'
        if ((Get-FileHash -LiteralPath "$zip.part").Hash -ne $sha) {throw 'Blender SHA-256 mismatch'}
        Move-Item -LiteralPath "$zip.part" -Destination $zip -Force
    }
    tar.exe -xf $zip -C $tool
    Confirm-ToolExit 'Extract Blender'
}
& $binary --version
Confirm-ToolExit 'Blender'
node --input-type=module -e "import {chromium} from 'playwright'; const browser=await chromium.launch({channel:process.env.PLAYWRIGHT_CHANNEL || 'chrome'}); await browser.close()"
Confirm-ToolExit 'Chrome or PLAYWRIGHT_CHANNEL'
