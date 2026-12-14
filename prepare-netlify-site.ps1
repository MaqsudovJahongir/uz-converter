$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath($PSScriptRoot)
$site = Join-Path $root "public-site"
New-Item -ItemType Directory -Force -Path $site | Out-Null

$files = @(
  "index.html",
  "styles.css",
  "app.js",
  "converter.js",
  "manifest.webmanifest",
  "sw.js",
  "icon.svg",
  "icon-192.png",
  "icon-512.png",
  "_headers"
)
foreach ($file in $files) {
  Copy-Item -LiteralPath (Join-Path $root $file) -Destination $site -Force
}
Copy-Item -LiteralPath (Join-Path $root "libs") -Destination $site -Recurse -Force

$indexPath = Join-Path $site "index.html"
$index = [System.IO.File]::ReadAllText($indexPath)
$index = $index.Replace(
  '<meta name="legacy-doc-api" content="enabled">',
  '<meta name="legacy-doc-api" content="disabled">'
)
[System.IO.File]::WriteAllText($indexPath, $index, (New-Object System.Text.UTF8Encoding($false)))

Write-Host "Netlify uchun tayyor sayt papkasi: $site"
