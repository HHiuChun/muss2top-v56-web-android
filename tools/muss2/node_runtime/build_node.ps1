param([Parameter(Mandatory=$true)][string]$BunPath,[Parameter(Mandatory=$true)][string]$OutputFile)
$ErrorActionPreference='Stop'
if(-not(Test-Path -LiteralPath $BunPath -PathType Leaf)){throw 'Specify Bun on a modern build machine.'}
if(Test-Path -LiteralPath $OutputFile){throw 'Output already exists. Choose a new build path.'}
$entry=Join-Path $PSScriptRoot 'main.ts'
Push-Location $PSScriptRoot
try {
    & $BunPath install --frozen-lockfile --ignore-scripts
    if($LASTEXITCODE -ne 0){throw 'Pinned dependency install failed'}
    & $BunPath build $entry --target=node --format=cjs ('--outfile='+$OutputFile)
    if($LASTEXITCODE -ne 0){throw 'Node gateway build failed'}
} finally {Pop-Location}
