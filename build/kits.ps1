# Package only explicit teaching files. Never walk a data or user directory.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$kits = Get-Content -LiteralPath (Join-Path $root 'content/kits.json') -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable
foreach ($course in 'review','proposal','talk','nhanes') {
    $out = Join-Path $root "toolkit/$course-kit.zip"
    $stream = [IO.MemoryStream]::new()
    $zip = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create, $true)
    try {
        $texts = $kits[$course]
        if ($course -eq 'nhanes') {
            $script = Get-Content -Raw -Encoding utf8 -LiteralPath (Join-Path $root 'toolkit/nhanes-bmi.R')
            $texts['nhanes-bmi.R'] = $script
            $texts['practice.R'] = $script.Replace('practice <- FALSE','practice <- TRUE')
            foreach ($name in 'inputs.csv','bmi.csv','flow.csv','means.png') {
                $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $root "toolkit/nhanes-reference/$name"),"reference/$name")
            }
        }
        foreach ($item in $texts.GetEnumerator()) {
            if ($item.Key -notmatch '^[a-zA-Z0-9_-]+\.(csv|txt|R)$') { throw "Unexpected file in kit" }
            $entry = $zip.CreateEntry($item.Key)
            $writer = [IO.StreamWriter]::new($entry.Open(),[Text.UTF8Encoding]::new($item.Key.EndsWith('.csv')))
            try { $writer.WriteLine($item.Value.TrimEnd()) } finally { $writer.Dispose() }
        }
    } finally { $zip.Dispose() }
    try { [IO.File]::WriteAllBytes($out,$stream.ToArray()) } finally { $stream.Dispose() }
}
