param([Parameter(Mandatory=$true)][string]$BunPath)
$ErrorActionPreference='Stop'
if(-not(Test-Path -LiteralPath $BunPath -PathType Leaf)){throw 'Specify Bun on a modern development machine; not the2012R2 VPS.'}
$releaseRoot=Split-Path -Parent $PSScriptRoot
$frontend=Join-Path $PSScriptRoot 'frontend'
$public=Join-Path $frontend 'public'
foreach($name in @('muss2','backdrops','dev','fonts','game-assets','game-assets-muss2','game-assets-v097d','icons','items','js','packs','skyline','ui','manifest.webmanifest','sw.js','assets-index.json','assets-index-muss2.json','assets-index-v097d.json')){
    Copy-Item -LiteralPath (Join-Path $releaseRoot ('dist\'+$name)) -Destination $public -Recurse -Force
}
Push-Location $frontend
try {
    & $BunPath install --frozen-lockfile --ignore-scripts
    if($LASTEXITCODE -ne 0){throw 'Frontend install failed'}
    & $BunPath install --cwd install --frozen-lockfile --ignore-scripts
    if($LASTEXITCODE -ne 0){throw 'Installer dependency install failed'}
} finally {Pop-Location}
Write-Host 'Frontend prepared. Node gateway dependencies/build are separate under tools/muss2/node_runtime.'
