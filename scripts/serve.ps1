# Simple static web server for previewing the Museum of Zoological Sciences locally.
# Usage: powershell -ExecutionPolicy Bypass -File scripts\serve.ps1
# Then open http://localhost:8765/ in your browser.
param([int]$Port = 8765)

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()

$mime = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.png'  = 'image/png'
  '.gif'  = 'image/gif'
  '.txt'  = 'text/plain; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
}

Write-Host "Serving $root at http://localhost:$Port/ (Ctrl+C to stop)"

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
    if ($path -eq '/') { $path = '/index.html' }
    $file = Join-Path $root ($path.TrimStart('/').Replace('/', '\'))
    if (-not $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase)) {
      $ctx.Response.StatusCode = 403
      $ctx.Response.Close()
      continue
    }
    if (Test-Path $file -PathType Leaf) {
      $ext = [IO.Path]::GetExtension($file).ToLower()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
      $bytes = [IO.File]::ReadAllBytes($file)
      $ctx.Response.ContentLength64 = [long]$bytes.Length
      if ($ctx.Request.HttpMethod -ne 'HEAD') {
        try { $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length); $ctx.Response.OutputStream.Flush() } catch { }
      }
    } else {
      $ctx.Response.StatusCode = 404
      $body = [Text.Encoding]::UTF8.GetBytes('404 Not Found')
      $ctx.Response.ContentLength64 = [long]$body.Length
      if ($ctx.Request.HttpMethod -ne 'HEAD') {
        try { $ctx.Response.OutputStream.Write($body, 0, $body.Length) } catch { }
      }
    }
    try { $ctx.Response.Close() } catch { }
  } catch {
    Write-Host "Server error: $($_.Exception.Message)"
  }
}
