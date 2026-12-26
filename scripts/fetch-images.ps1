# Fetches genuine zoological photographs from Wikipedia / Wikimedia Commons
# and saves them locally in assets/images for the Zoology Museum website.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$imgDir = Join-Path $root 'assets\images'
New-Item -ItemType Directory -Force -Path $imgDir | Out-Null
$credits = @()
$ua = 'CollegeZoologyMuseum/1.0 (educational website; contact: college-bio@example.edu)'

function Get-Slug([string]$text) {
  return ($text.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
}

function Save-Image([string]$url, [string]$slug, [string]$credit) {
  if (-not $url) { return $false }
  $dest = Join-Path $imgDir ($slug + '.jpg')
  if (Test-Path $dest) { return $true }
  try {
    Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing -TimeoutSec 30 -Headers @{ 'User-Agent' = $ua }
    if ((Get-Item $dest).Length -lt 2000) { Remove-Item $dest -Force; return $false }
    $script:credits += "$slug | $credit | $url"
    return $true
  } catch {
    if (Test-Path $dest) { Remove-Item $dest -Force -ErrorAction SilentlyContinue }
    return $false
  }
}

# 1. Collect scientific names from data files
$names = @()
Get-ChildItem (Join-Path $root 'js\data') -Filter '*.js' | ForEach-Object {
  $content = Get-Content $_.FullName -Raw
  $matches = [regex]::Matches($content, "scientific:\s*'([^']+)'")
  foreach ($m in $matches) { $names += $m.Groups[1].Value }
}
$names = $names | Select-Object -Unique
Write-Host "Specimen names found: $($names.Count)"

# 2. Batch Wikipedia pageimages (50 titles per request)
$lookup = @{}
for ($i = 0; $i -lt $names.Count; $i += 40) {
  $batch = @($names[$i..([Math]::Min($i + 39, $names.Count - 1))])
  $titles = ($batch | ForEach-Object { [Uri]::EscapeDataString($_) }) -join '|'
  $api = "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&pithumbsize=900&redirects=1&titles=$titles"
  try {
    $res = Invoke-RestMethod -Uri $api -TimeoutSec 40 -Headers @{ 'User-Agent' = $ua }
    foreach ($p in $res.query.pages.PSObject.Properties) {
      $page = $p.Value
      if ($page.thumbnail -and $page.thumbnail.source) {
        $key = ($page.title -replace '\s*\(.*\)\s*$', '').Trim()
        $lookup[$key] = $page.thumbnail.source
      }
    }
  } catch { Write-Host "Wikipedia batch error: $($_.Exception.Message)" }
}
Write-Host "Wikipedia thumbnails resolved: $($lookup.Count)"

# 3. Download exact-name thumbnails
$missing = @()
foreach ($name in $names) {
  $slug = Get-Slug $name
  $url = $null
  if ($lookup.ContainsKey($name)) { $url = $lookup[$name] }
  if (-not $url) {
    # Try genus / first two words
    $parts = $name -split '\s+'
    $short = if ($parts.Count -gt 1 -and $parts[1] -match '^(sp\.|sp)$') { $parts[0] } else { ($parts[0..([Math]::Min(1, $parts.Count - 1))] -join ' ') }
    if ($lookup.ContainsKey($short)) { $url = $lookup[$short] }
  }
  if ($url) {
    $ok = Save-Image $url $slug "Wikipedia: $name"
    if (-not $ok) { $missing += $name }
  } else {
    $missing += $name
  }
}
Write-Host "Downloaded after Wikipedia pass: $($names.Count - $missing.Count); missing: $($missing.Count)"

# 4. Commons image search fallback for missing names
$savedFallback = 0
foreach ($name in $missing) {
  $slug = Get-Slug $name
  $q = [Uri]::EscapeDataString($name + ' animal')
  $api = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=$q&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url|mime&iiurlwidth=900&format=json"
  try {
    $res = Invoke-RestMethod -Uri $api -TimeoutSec 30 -Headers @{ 'User-Agent' = $ua }
    $candidates = @()
    foreach ($p in $res.query.pages.PSObject.Properties) {
      $info = $p.Value.imageinfo[0]
      if ($info -and $info.mime -match '^image/(jpeg|png)$' -and $info.thumburl) { $candidates += $info }
    }
    foreach ($c in $candidates) {
      if (Save-Image $c.thumburl $slug "Wikimedia Commons search: $name") { $savedFallback++; break }
    }
  } catch { }
}
Write-Host "Commons fallback saved: $savedFallback"

# 5. Hero & gallery atmospheric images
$heroes = @{
  'hero-museum' = 'Natural history museum interior'
  'hero-cell' = 'Animal cell illustration'
  'hero-evolution' = 'Fossil dinosaur skeleton museum'
  'hero-ecology' = 'Tropical forest canopy'
  'hero-specimens' = 'Butterfly collection entomology'
  'hero-skeleton' = 'Human skeleton museum display'
}
foreach ($h in $heroes.GetEnumerator()) {
  $dest = Join-Path $imgDir ($h.Key + '.jpg')
  if (Test-Path $dest) { continue }
  $q = [Uri]::EscapeDataString($h.Value)
  $api = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=$q&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|mime&iiurlwidth=1600&format=json"
  try {
    $res = Invoke-RestMethod -Uri $api -TimeoutSec 30 -Headers @{ 'User-Agent' = $ua }
    foreach ($p in $res.query.pages.PSObject.Properties) {
      $info = $p.Value.imageinfo[0]
      if ($info -and $info.mime -match '^image/(jpeg|png)$' -and $info.thumburl) {
        if (Save-Image $info.thumburl $h.Key "Wikimedia Commons: $($h.Value)") { break }
      }
    }
  } catch { }
}

$creditsPath = Join-Path $imgDir 'CREDITS.txt'
($credits | Sort-Object) | Set-Content -Path $creditsPath -Encoding UTF8
Write-Host "Total images in assets/images: $((Get-ChildItem $imgDir -Filter '*.jpg').Count)"
