# 生成断网包。先运行 node build/build.cjs，再在仓库根目录执行本脚本。
# assets/en-dict.json 只给测试脚本用，浏览器不加载，所以不打包（临时移出，压完再放回）。
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $root 'offline\med-ai-handbook.zip'
$dict = Join-Path $root 'assets\en-dict.json'
$stash = Join-Path ([System.IO.Path]::GetTempPath()) 'med-ai-en-dict.json.stash'
$items = @(
  'index.html', 'app.html', 'search-index.json', 'sitemap.xml', 'robots.txt',
  'LICENSE', 'README.md', 'cases', 'toolkit', 'assets', 'offline\manifest.json', 'offline\README.txt'
) | ForEach-Object { Join-Path $root $_ } | Where-Object { Test-Path -LiteralPath $_ }
$moved = $false
if (Test-Path -LiteralPath $dict) { Move-Item -LiteralPath $dict -Destination $stash -Force; $moved = $true }
try {
  if (Test-Path -LiteralPath $out) { Remove-Item -LiteralPath $out -Force }
  Compress-Archive -LiteralPath $items -DestinationPath $out -CompressionLevel Optimal
}
finally {
  if ($moved -and (Test-Path -LiteralPath $stash)) { Move-Item -LiteralPath $stash -Destination $dict -Force }
}
$size = (Get-Item -LiteralPath $out).Length
Write-Output "OFFLINE ZIP: $out ($([math]::Round($size/1MB,2)) MB)"
