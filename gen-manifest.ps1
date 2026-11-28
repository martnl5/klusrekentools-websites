$ErrorActionPreference = 'Stop'
$k = 'C:\Users\user\Shared\Projecten\Klusrekentools\Website\release-kandidaat-2026-11-27'
$manifest = @{}
foreach ($site in @('nl', 'be', 'de', 'fr')) {
  $base = Join-Path $k $site
  $files = Get-ChildItem $base -Recurse -File | Where-Object {
    $_.FullName -notmatch '\\node_modules\\' -and $_.FullName -notmatch '\\dist\\'
  }
  $entries = @()
  foreach ($f in $files) {
    $rel = $f.FullName.Substring($base.Length + 1).Replace('\', '/')
    $h = (Get-FileHash $f.FullName -Algorithm SHA256).Hash.ToLower()
    $entries += [ordered]@{ path = $rel; sha256 = $h; bytes = $f.Length }
  }
  $manifest[$site] = [ordered]@{ count = $entries.Count; files = $entries }
  Write-Output ($site + ': ' + $entries.Count + ' bestanden gehasht')
}
$manifest | ConvertTo-Json -Depth 6 | Set-Content -Path (Join-Path $k 'manifest.json') -Encoding UTF8
Write-Output 'manifest.json geschreven'