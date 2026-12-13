param([switch]$Verify)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if (!(Test-Path 'dist/index.html')) {throw 'Run npm run build first'}
$out = Join-Path $PWD 'release/OrchidFrontier-Atelier'
$sdk = Join-Path $PWD 'output/webview2'
$archive=Join-Path $PWD 'output/webview2.zip'
New-Item -ItemType Directory -Path $out,output -Force | Out-Null
if (!(Test-Path $archive)) {
    curl.exe -fsSL --retry 3 --output $archive 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg'
}
if((Get-FileHash $archive).Hash -ne '5EA526BBD728ADDA0DA4D31219267E96460494A427E4894C4E09D9F320F4B9AA'){throw 'WebView2 SDK checksum mismatch'}
if (!(Test-Path $sdk)){Expand-Archive -LiteralPath $archive -DestinationPath $sdk}
$core = 'Microsoft.Web.WebView2.Core.dll'
$win = 'Microsoft.Web.WebView2.WinForms.dll'
Copy-Item "$sdk/lib/net462/$core","$sdk/lib/net462/$win","$sdk/runtimes/win-x64/native/WebView2Loader.dll" $out
Copy-Item "$sdk/LICENSE.txt" "$out/WebView2-LICENSE.txt"
Copy-Item "$sdk/NOTICE.txt" "$out/WebView2-NOTICE.txt"
Copy-Item 'node_modules/three/LICENSE' "$out/Three-LICENSE.txt"
Copy-Item 'desktop/使用说明.txt' $out
$exe = "$out\幽兰边境.exe"
& "$env:SystemRoot\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /codepage:65001 /target:winexe /win32icon:desktop\Orchid.ico /platform:x64 /optimize+ "/r:$out\$core" "/r:$out\$win" "/out:$exe" 'desktop\Orchid.cs'
if($LASTEXITCODE -ne 0){throw 'Desktop build failed'}
if(Test-Path "$out/Game"){
    $existing=(Resolve-Path -LiteralPath "$out/Game").Path
    if($existing -ne (Join-Path $PWD 'release\OrchidFrontier-Atelier\Game') -or (Get-Item -LiteralPath $existing).LinkType){throw 'Unexpected target'}
    Remove-Item -LiteralPath $existing -Recurse -Force
}
Copy-Item -Recurse -LiteralPath 'dist' "$out/Game"
if($Verify){
    $process=Start-Process -FilePath $exe -ArgumentList '--verify' -WindowStyle Hidden -PassThru
    if(!$process.WaitForExit(50000)){throw 'Verification timed out'}
    Get-Content -LiteralPath "$env:TEMP\Orchid.Verify\status.txt" -Encoding UTF8
    if($process.ExitCode -ne 0){throw 'WebView2 did not reach the playable scene'}
}
Compress-Archive -Path $out -DestinationPath 'release/OrchidFrontier-Atelier-Windows-x64.zip' -Force
