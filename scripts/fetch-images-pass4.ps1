# Targeted completion of the final few specimen and banner photographs.
$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$imgDir = Join-Path $root 'assets\images'
$creditsPath = Join-Path $imgDir 'CREDITS.txt'
$ua = 'CollegeZoologyMuseum/1.0 (educational website; contact: college-bio@example.edu)'
$credits = New-Object 'System.Collections.Generic.List[string]'
foreach ($line in (Get-Content $creditsPath)) { $credits.Add($line) }

function Save-Image([string]$url, [string]$slug, [string]$credit) {
  if (-not $url) { return $false }
  $dest = Join-Path $imgDir ($slug + '.jpg')
  $tmp = Join-Path $imgDir ($slug + '.tmp')
  try {
    Invoke-WebRequest -Uri $url -OutFile $tmp -UseBasicParsing -TimeoutSec 35 -Headers @{ 'User-Agent' = $ua }
    $bytes = [IO.File]::ReadAllBytes($tmp)
    if ($bytes.Length -lt 2000) { Remove-Item $tmp -Force; return $false }
    if ($bytes[0] -eq 0x89 -and $bytes[1] -eq 0x50) {
      $bmp = [System.Drawing.Bitmap]::FromFile($tmp)
      $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Jpeg)
      $bmp.Dispose(); Remove-Item $tmp -Force
    } elseif ($bytes[0] -eq 0xFF -and $bytes[1] -eq 0xD8) {
      Move-Item $tmp $dest -Force
    } else { Remove-Item $tmp -Force; return $false }
    $line = "$slug | $credit | $url"
    if (-not $script:credits.Contains($line)) { $script:credits.Add($line) }
    Write-Host "Saved $slug ($($bytes.Length) bytes)"
    return $true
  } catch {
    Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    Write-Host "  failed $slug : $($_.Exception.Message)"
    return $false
  }
}

# Wikipedia page images (redirect-aware)
$targets = @{
  'dactylioceras-sp' = 'Dactylioceras'
  'palaemon-malcolmsonii' = 'Palaemon'
  'palamnaeus-swammerdami' = 'Hottentotta tamulus'
  'hero-cell' = 'Animal cell'
  'hero-ecology' = 'Tropical rainforest'
  'hero-skeleton' = 'Human skeleton'
}
foreach ($t in $targets.GetEnumerator()) {
  $dest = Join-Path $imgDir ($t.Key + '.jpg')
  if (Test-Path $dest) { continue }
  $api = 'https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&pithumbsize=1200&redirects=1&titles=' + [Uri]::EscapeDataString($t.Value)
  try {
    $r = Invoke-RestMethod -Uri $api -TimeoutSec 35 -Headers @{ 'User-Agent' = $ua }
    foreach ($p in $r.query.pages.PSObject.Properties) {
      if ($p.Value.thumbnail -and $p.Value.thumbnail.source) {
        if (Save-Image $p.Value.thumbnail.source $t.Key "Wikipedia: $($t.Value) ($($p.Value.title))") { break }
      }
    }
  } catch { Write-Host "  API failed for $($t.Key): $($_.Exception.Message)" }
  Start-Sleep -Milliseconds 450
}

# Commons fallback for any still missing
$fallbacks = @{
  'palaemon-malcolmsonii' = 'Palaemon shrimp'
  'palamnaeus-swammerdami' = 'Scorpion India'
  'hero-cell' = 'Eukaryotic cell microscopy'
  'hero-ecology' = 'Rainforest canopy'
  'hero-skeleton' = 'Human skeleton articulation'
}
foreach ($f in $fallbacks.GetEnumerator()) {
  if (Test-Path (Join-Path $imgDir ($f.Key + '.jpg'))) { continue }
  $api = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=' + [Uri]::EscapeDataString($f.Value) + '&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|mime&iiurlwidth=1200&format=json'
  try {
    $r = Invoke-RestMethod -Uri $api -TimeoutSec 35 -Headers @{ 'User-Agent' = $ua }
    foreach ($p in $r.query.pages.PSObject.Properties) {
      $i = $p.Value.imageinfo[0]
      if ($i -and $i.mime -match '^image/(jpeg|png)$' -and $i.thumburl -and $p.Value.title -notmatch '(?i)(map|diagram|chart|logo|flag)') {
        if (Save-Image $i.thumburl $f.Key "Wikimedia Commons: $($p.Value.title)") { break }
      }
    }
  } catch { }
  Start-Sleep -Milliseconds 450
}

($credits | Sort-Object -Unique) | Set-Content -Path $creditsPath -Encoding UTF8
Write-Host "Total jpgs: $((Get-ChildItem $imgDir -Filter '*.jpg').Count)"
