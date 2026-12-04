# 生成断网包。先运行 node build/build.cjs，再在仓库根目录执行本脚本。
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'offline\med-ai-handbook.zip'
$items = @(
  'index.html', 'app.html', 'search-index.json', 'sitemap.xml', 'robots.txt',
  'LICENSE', 'README.md', 'cases', 'toolkit', 'assets', 'offline\manifest.json', 'offline\README.txt'
) | ForEach-Object { Join-Path $root $_ } | Where-Object { Test-Path -LiteralPath $_ }
if (Test-Path -LiteralPath $out) { Remove-Item -LiteralPath $out -Force }
Compress-Archive -LiteralPath $items -DestinationPath $out -CompressionLevel Optimal
$size = (Get-Item -LiteralPath $out).Length
Write-Output "OFFLINE ZIP: $out ($([math]::Round($size/1MB,2)) MB)"
