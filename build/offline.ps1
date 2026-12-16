# Build the offline archive from an explicit manifest without changing source files.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
& (Join-Path $PSScriptRoot 'kits.ps1')
$out = Join-Path $root 'offline\med-ai-handbook.zip'
$manifest = Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $root 'offline\manifest.json') | ConvertFrom-Json
$files = [ordered]@{}
foreach ($path in $manifest.files) { $files[$path] = $path }
foreach ($path in 'LICENSE','README.md','robots.txt','404.html') { $files[$path] = $path }
foreach ($item in Get-ChildItem -LiteralPath (Join-Path $root 'assets') -Filter 'share-*' -File | Sort-Object Name) {
    $path = 'assets/' + $item.Name
    $files[$path] = $path
}
$files['README.txt'] = 'offline/README.txt'
$files['manifest.json'] = 'offline/manifest.json'
$temp = Join-Path $root ('offline/' + [guid]::NewGuid().ToString() + '.zip')
try {
    $zip = [IO.Compression.ZipFile]::Open($temp, [IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($item in $files.GetEnumerator()) {
            if ($item.Value -match '(^/|\\|:|\.\.)') { throw "Invalid package path: $($item.Value)" }
            $source = Join-Path $root $item.Value
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$source,$item.Key,[IO.Compression.CompressionLevel]::Optimal)
        }
    } finally { $zip.Dispose() }
    [IO.File]::Move($temp, $out, $true)
} finally {
    if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Force }
}
Write-Output "OFFLINE ZIP: $($files.Count) files, $((Get-Item -LiteralPath $out).Length) bytes"
