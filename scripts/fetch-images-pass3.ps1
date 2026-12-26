# Third pass: throttled, redirect-aware Wikipedia + Commons image completion.
$ErrorActionPreference = 'Continue'
Add-Type -AssemblyName System.Drawing
$root = Split-Path -Parent $PSScriptRoot
$imgDir = Join-Path $root 'assets\images'
$creditsPath = Join-Path $imgDir 'CREDITS.txt'
$ua = 'CollegeZoologyMuseum/1.0 (educational website; contact: college-bio@example.edu)'
$credits = New-Object 'System.Collections.Generic.List[string]'
if (Test-Path $creditsPath) { foreach ($line in (Get-Content $creditsPath)) { $credits.Add($line) } }

function Get-Slug([string]$text) { return ($text.ToLower() -replace '[^a-z0-9]+', '-').Trim('-') }

function Save-Image([string]$url, [string]$slug, [string]$credit) {
  if (-not $url) { return $false }
  $dest = Join-Path $imgDir ($slug + '.jpg')
  if (Test-Path $dest) { return $true }
  $tmp = Join-Path $imgDir ($slug + '.tmp')
  try {
    Invoke-WebRequest -Uri $url -OutFile $tmp -UseBasicParsing -TimeoutSec 35 -Headers @{ 'User-Agent' = $ua }
    $bytes = [IO.File]::ReadAllBytes($tmp)
    if ($bytes.Length -lt 2000) { Remove-Item $tmp -Force; return $false }
    if ($bytes[0] -eq 0x89 -and $bytes[1] -eq 0x50) {
      # PNG returned for a .jpg target: convert to real JPEG
      $bmp = [System.Drawing.Bitmap]::FromFile($tmp)
      $bmp.Save($dest, [System.Drawing.Imaging.ImageFormat]::Jpeg)
      $bmp.Dispose()
      Remove-Item $tmp -Force
    } elseif ($bytes[0] -eq 0xFF -and $bytes[1] -eq 0xD8) {
      Move-Item $tmp $dest -Force
    } else {
      Remove-Item $tmp -Force -ErrorAction SilentlyContinue
      return $false
    }
    if (-not $script:credits.Contains("$slug | $credit | $url")) { $script:credits.Add("$slug | $credit | $url") }
    return $true
  } catch {
    Remove-Item $tmp -Force -ErrorAction SilentlyContinue
    Write-Host "  download failed ($slug): $($_.Exception.Message)"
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
Write-Host "Missing before pass 3: $($missing.Count)"

$urlByOriginal = @{}
for ($i = 0; $i -lt $missing.Count; $i += 20) {
  $batch = @($missing[$i..([Math]::Min($i + 19, $missing.Count - 1))])
  $titles = ($batch | ForEach-Object { [Uri]::EscapeDataString($_) }) -join '|'
  $api = "https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&pithumbsize=800&redirects=1&normalized=1&titles=$titles"
  try {
    $res = Invoke-RestMethod -Uri $api -TimeoutSec 40 -Headers @{ 'User-Agent' = $ua }
    $toOrig = @{}
    foreach ($n in $batch) { $toOrig[$n] = $n }
    $chain = New-Object 'System.Collections.Generic.List[object]'
    if ($res.query.normalized) { foreach ($n in @($res.query.normalized)) { $chain.Add([pscustomobject]@{ From = $n.from; To = $n.to }) } }
    if ($res.query.redirects) { foreach ($rd in @($res.query.redirects)) { $chain.Add([pscustomobject]@{ From = $rd.from; To = $rd.to }) } }
    # Resolve potentially multi-step redirect/normalization chains
    for ($pass = 0; $pass -lt 5; $pass++) {
      foreach ($pair in $chain) {
        if ($toOrig.ContainsKey($pair.From)) { $toOrig[$pair.To] = $toOrig[$pair.From] }
      }
    }
    foreach ($p in $res.query.pages.PSObject.Properties) {
      $page = $p.Value
      if ($page.thumbnail -and $page.thumbnail.source -and $toOrig.ContainsKey($page.title)) {
        $urlByOriginal[$toOrig[$page.title]] = $page.thumbnail.source
      }
    }
  } catch { Write-Host "Batch API error: $($_.Exception.Message)" }
  Start-Sleep -Milliseconds 400
}
Write-Host "Resolved via Wikipedia: $($urlByOriginal.Count)"

$got = 0
$still = @()
foreach ($name in $missing) {
  $slug = Get-Slug $name
  if ($urlByOriginal.ContainsKey($name)) {
    if (Save-Image $urlByOriginal[$name] $slug "Wikipedia: $name") { $got++ } else { $still += $name }
    Start-Sleep -Milliseconds 400
  } else { $still += $name }
}
Write-Host "Wikipedia downloads: $got; still missing: $($still.Count)"

$fromCommons = 0
foreach ($name in $still) {
  $slug = Get-Slug $name
  $genus = ($name -split '\s+')[0]
  $queries = @("`"$name`"", ($name -replace '\s+sp\.?$', ''), $genus)
  foreach ($q0 in $queries) {
    if (-not $q0 -or $q0.Length -lt 3) { continue }
    $q = [Uri]::EscapeDataString($q0)
    $api = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=$q&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|mime&iiurlwidth=800&format=json"
    try {
      $res = Invoke-RestMethod -Uri $api -TimeoutSec 30 -Headers @{ 'User-Agent' = $ua }
      $cands = @()
      foreach ($p in $res.query.pages.PSObject.Properties) {
        $info = $p.Value.imageinfo[0]
        if ($info -and $info.mime -match '^image/(jpeg|png)$' -and $info.thumburl -and $p.Value.title -notmatch '(?i)(map|diagram|location|distribution|chart|flag|logo|skeleton diagram|range|cladogram|phylogen|skull diagram)') {
          $cands += [PSCustomObject]@{ Title = $p.Value.title; Info = $info }
        }
      }
      # Prefer files whose title mentions the genus
      $cands = $cands | Sort-Object { if ($_.Title -match [regex]::Escape($genus)) { 0 } else { 1 } }
      foreach ($c in $cands) {
        if (Save-Image $c.Info.thumburl $slug "Wikimedia Commons: $($c.Title)") { $fromCommons++; break }
        Start-Sleep -Milliseconds 300
      }
      if (Test-Path (Join-Path $imgDir ($slug + '.jpg'))) { break }
    } catch { Write-Host "  Commons search error ($name): $($_.Exception.Message)" }
    Start-Sleep -Milliseconds 400
  }
}
Write-Host "Commons downloads: $fromCommons"

# Hero / banner photographs
$heroes = @{
  'hero-cell' = 'Animal cell microscope fluorescence'
  'hero-evolution' = 'Dinosaur fossil skeleton museum'
  'hero-ecology' = 'Tropical rainforest canopy'
  'hero-specimens' = 'Butterfly collection display museum'
  'hero-skeleton' = 'Articulated human skeleton museum'
}
foreach ($h in $heroes.GetEnumerator()) {
  $dest = Join-Path $imgDir ($h.Key + '.jpg')
  if (Test-Path $dest) { continue }
  $q = [Uri]::EscapeDataString($h.Value)
  $api = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=$q&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|mime&iiurlwidth=1400&format=json"
  try {
    $res = Invoke-RestMethod -Uri $api -TimeoutSec 30 -Headers @{ 'User-Agent' = $ua }
    foreach ($p in $res.query.pages.PSObject.Properties) {
      $info = $p.Value.imageinfo[0]
      if ($info -and $info.mime -match '^image/(jpeg|png)$' -and $info.thumburl -and $p.Value.title -notmatch '(?i)(map|diagram|chart|logo|flag)') {
        if (Save-Image $info.thumburl $h.Key "Wikimedia Commons: $($h.Value)") { Write-Host "Hero saved: $($h.Key)"; break }
      }
    }
  } catch { }
  Start-Sleep -Milliseconds 400
}

($credits | Sort-Object -Unique) | Set-Content -Path $creditsPath -Encoding UTF8
$finalMissing = @($names | Where-Object { -not (Test-Path (Join-Path $imgDir ((Get-Slug $_) + '.jpg'))) })
Write-Host "Final specimen images: $($names.Count - $finalMissing.Count) / $($names.Count)"
Write-Host "Still missing: $($finalMissing -join ', ')"
Write-Host "Total jpgs: $((Get-ChildItem $imgDir -Filter '*.jpg').Count)"
