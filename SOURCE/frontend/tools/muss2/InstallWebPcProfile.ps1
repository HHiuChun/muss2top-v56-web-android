# Prepare a fresh web deployment only. The GS configuration is always read-only.
[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$Dist,
    [Parameter(Mandatory=$true)][string]$GameServerCommon,
    [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-fA-F]{64}$')][string]$ExpectedModuleSha256
)
$ErrorActionPreference = 'Stop'
$distRoot = (Get-Item -LiteralPath $Dist).FullName
$policyDir = Join-Path $distRoot 'assets\pc-check'
$policy = Join-Path $policyDir 'server.json'
if (Test-Path -LiteralPath $policyDir) {throw 'Use a fresh staging directory. Existing policy directory was not changed.'}
$rows = @(Get-Content -LiteralPath $GameServerCommon)
$sections = @($rows | Where-Object {$_ -match '^\s*\['})
if ($sections.Count -ne 1 -or $sections[0] -notmatch '^\s*\[GameServerInfo\]\s*$') {throw 'Unexpected config sections.'}
$inside = $false
$rules = @{ServerCode='20'; ServerPort='55901'; MainChecksum='0'}
$seen = @{}
foreach ($row in $rows) {
    if ($row -match '^\s*\[GameServerInfo\]\s*$') {$inside = $true;continue}
    if ($row -notmatch '^\s*(ServerCode|ServerPort|MainChecksum)\b') {continue}
    $field = $Matches[1]
    if (-not $inside -or $seen.ContainsKey($field) -or $row -notmatch ('^\s*'+$field+'\s*=\s*'+$rules[$field]+'\s*(;.*)?$')) {
        throw 'This deployment does not support Web PC content checks. Keep the server policy intact.'
    }
    $seen[$field]=$true
}
if ($seen.Count -ne $rules.Count) {throw 'Missing explicit server policy.'}
$html = Get-Content -LiteralPath (Join-Path $distRoot 'index.html') -Raw
$tags = [regex]::Matches($html,'<script\s+type="module"[^>]*\ssrc="\.(/assets/index-[A-Za-z0-9_-]+\.js)"')
if ($tags.Count -ne 1) {throw 'Expected one web entry module.'}
$entry = $tags[0].Groups[1].Value
$path = Join-Path $distRoot $entry.Substring(1)
$sha = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
if ($sha -ne $ExpectedModuleSha256) {throw 'Web entry differs from the release.'}
$public = [ordered]@{version=1;channel=20;entry=$entry;sha256=$sha;settings=@{webPcCheck='web-module-v1'}}
[void][IO.Directory]::CreateDirectory($policyDir)
$handle = [IO.File]::Open($policy,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
try {
    $data = [Text.Encoding]::ASCII.GetBytes(($public | ConvertTo-Json -Compress))
    $handle.Write($data,0,$data.Length)
} finally {$handle.Dispose()}
Write-Output 'Verified Web PC Sub PK profile staged. GameServer was not changed.'
