$ErrorActionPreference = 'Stop'
$root = 'C:\Users\user\Shared\Projecten\Klusrekentools\Website'
$k = Join-Path $root 'release-kandidaat-2026-11-27'

$pairs = @(
  @{ name = 'nl'; src = Join-Path $root 'Nederland\update-25-11-2026-applinks\public_html' },
  @{ name = 'be'; src = Join-Path $root 'Belgie\update-25-11-2026-applinks\public_html' },
  @{ name = 'de'; src = Join-Path $root 'Duitsland\update-25-11-2026-applinks\public_html' }
)
foreach ($p in $pairs) {
  $dst = Join-Path $k ($p.name + '\public_html')
  if (Test-Path $dst) { Remove-Item $dst -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  Copy-Item -Path (Join-Path $p.src '*') -Destination $dst -Recurse -Force
  $count = (Get-ChildItem $dst -Recurse -File).Count
  Write-Output ($p.name + ': ' + $count + ' bestanden gekopieerd vanaf 25-11-applinks')
}

# FR: build-project. Kopieer bron + buildinputs (geen node_modules/dist).
$frSrc = Join-Path $root 'France'
$frDst = Join-Path $k 'fr'
if (Test-Path $frDst) { Remove-Item $frDst -Recurse -Force }
New-Item -ItemType Directory -Force -Path $frDst | Out-Null
foreach ($item in @('src','scripts','server','tests','build.mjs','package.json','package-lock.json','site.production.json')) {
  $s = Join-Path $frSrc $item
  if (Test-Path $s) { Copy-Item $s -Destination $frDst -Recurse -Force }
}
Write-Output ('fr: bron + buildinputs gekopieerd')
Write-Output 'Kandidaten opgezet.'