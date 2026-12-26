# Second pass: resolve Wikipedia redirects properly and fetch remaining specimens + hero images.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
$imgDir = Join-Path $root 'assets\images'
$creditsPath = Join-Path $imgDir 'CREDITS.txt'
$ua = 'CollegeZoologyMuseum/1.0 (educational website; contact: college-bio@example.edu)'
$credits = if (Test-Path $creditsPath) { [System.Collections.Generic.List[string]](Get-Content $creditsPath) } else { [System.Collections.Generic.List[string]]::new() }

function Get-Slug([string]$text) { return ($text.ToLower() -replace '[^a-z0-9]+', '-').Trim('-') }

function Save-Image([string]$url, [string]$slug, [string]$credit) {
  if (-not $url) { return $false }
  $dest = Join-Path $imgDir ($slug + '.jpg')
  if (Test-Path $dest) { return $true }
  try {
    Invoke-WebRequest -Uri $url -OutFile $dest -UseBasicParsing -TimeoutSec 30 -Headers @{ 'User-Agent' = $ua }
    if ((Get-Item $dest).Length -lt 2000) { Remove-Item $dest -Force; return $false }
    $script:credits.Add("$slug | $credit | $url")
    return $true
  } catch {
    if (Test-Path $dest) { Remove-Item $dest -Force -ErrorAction SilentlyContinue }
    return $false
  }
}

$names = @()
Get-ChildItem (Join-Path $root 'js\data') -Filter '*.js' | ForEach-Object {
  $c = Get-Content $_.FullName -Raw
  [regex]::Matches($c, "scientific:\s*'([^']+)'") | ForEach-Object { $names += $_.Groups[1].Value }
}
$names = $names | Select-Object -Unique
$missing = @($names | Where-Object { -not (Test-Path (Join-Path $imgDir ((Get-Slug $_) + '.jpg'))) })
Write-Host "Missing before pass 2: $($missing.Count)"

# Batch resolve with redirects + normalized mapping
$urlByOriginal = @{}
for ($i = 0; $i -lt $missing.Count; $i += 25) {
  $batch = @($missing[$i..([Math]::Min($i + 24, $missing.Count - 1))])
  $titles = ($batch | ForEach-Object { [Uri]::EscapeDataString($_) }) -join '|'
  $api = "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&pithumbsize=900&redirects=1&normalized=1&titles=$titles"
  try {
    $res = Invoke-RestMethod -Uri $api -TimeoutSec 40 -Headers @{ 'User-Agent' = $ua }
    # map page title -> original requested name
    $toOrig = @{}
    foreach ($n in $batch) { $toOrig[$n] = $n }
    if ($res.query.normalized) {
      foreach ($n in $res.query.normalized) { $toOrig[$n.to] = $toOrig[$n.from] }
    }
    if ($res.query.redirects) {
      foreach ($r in $res.query.redirects) { $toOrig[$r.to] = $toOrig[$r.from] }
    }
    foreach ($p in $res.query.pages.PSObject.Properties) {
      $page = $p.Value
      if ($page.thumbnail -and $page.thumbnail.source -and $toOrig.ContainsKey($page.title)) {
        $urlByOriginal[$toOrig[$page.title]] = $page.thumbnail.source
      }
    }
  } catch { Write-Host "Batch error: $($_.Exception.Message)" }
}
Write-Host "Resolved via redirect-aware API: $($urlByOriginal.Count)"

$still = @()
foreach ($name in $missing) {
  $slug = Get-Slug $name
  if ($urlByOriginal.ContainsKey($name)) {
    if (-not (Save-Image $urlByOriginal[$name] $slug "Wikipedia: $name")) { $still += $name }
  } else { $still += $name }
}
Write-Host "After Wikipedia pass 2, still missing: $($still.Count)"

# Commons search fallback: plain scientific name, then genus/common-name search
$got = 0
foreach ($name in $still) {
  $slug = Get-Slug $name
  $queries = @($name, ($name -replace '\s+sp\.?$', ''))
  foreach ($q0 in $queries) {
    if (-not $q0 -or $q0.Length -lt 3) { continue }
    $q = [Uri]::EscapeDataString($q0)
    $api = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=$q&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|mime&iiurlwidth=900&format=json"
    try {
      $res = Invoke-RestMethod -Uri $api -TimeoutSec 30 -Headers @{ 'User-Agent' = $ua }
      $cands = @()
      foreach ($p in $res.query.pages.PSObject.Properties) {
        $info = $p.Value.imageinfo[0]
        if ($info -and $info.mime -match '^image/(jpeg|png)$' -and $info.thumburl -and $p.Value.title -notmatch '(?i)(map|diagram|location|distribution|skull diagram|chart|flag|logo)') {
          $cands += $info
        }
      }
      foreach ($c in $cands) {
        if (Save-Image $c.thumburl $slug "Wikimedia Commons: $q0") { $got++; break }
      }
      if (Test-Path (Join-Path $imgDir ($slug + '.jpg'))) { break }
    } catch { }
  }
}
Write-Host "Commons fallback pass 2 saved: $got"

# Additional hero images
$heroes = @{
  'hero-cell' = 'Eukaryotic cell diagram microscope'
  'hero-evolution' = 'Dinosaur fossil skeleton museum'
  'hero-ecology' = 'Tropical rainforest canopy'
  'hero-specimens' = 'Butterfly collection museum'
  'hero-skeleton' = 'Articulated human skeleton'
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

($credits | Sort-Object -Unique) | Set-Content -Path $creditsPath -Encoding UTF8
Write-Host "Final image count: $((Get-ChildItem $imgDir -Filter '*.jpg').Count)"
