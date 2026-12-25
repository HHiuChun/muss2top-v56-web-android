#requires -Version 4.0
[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][string]$WebConfig,
  [Parameter(Mandatory=$true)][string]$SubConfig,
  [Parameter(Mandatory=$true)][string]$JoinConfig,
  [Parameter(Mandatory=$true)][string]$DataConfig
)
$ErrorActionPreference='Stop'
function Read-MuField([string]$FilePath,[string]$Key) {
  $values=@(foreach($line in [IO.File]::ReadLines((Get-Item -LiteralPath $FilePath).FullName)) {
    if($line -match ('^\s*'+[regex]::Escape($Key)+'\s*=\s*([^;]+)')) {
      ($Matches[1] -split '\s+//',2)[0].Trim().Trim('"')
    }
  })
  if($values.Count -ne 1 -or [string]::IsNullOrWhiteSpace($values[0])){throw "Missing or ambiguous field $Key"}
  return [string]$values[0]
}
function Get-MuSystemDsn([string]$DsnName){
  if($DsnName -notmatch '^[a-zA-Z0-9_. -]{1,64}$'){return $null}
  $base=[Microsoft.Win32.RegistryKey]::OpenBaseKey('LocalMachine','Registry32')
  try{
    $entry=$base.OpenSubKey(('SOFTWARE\ODBC\ODBC.INI\'+$DsnName),$false)
    if($null -eq $entry){return $null}
    try{
      $hostValue=[string]$entry.GetValue('Server')
      $catalogValue=[string]$entry.GetValue('Database')
      if([string]::IsNullOrWhiteSpace($hostValue) -or [string]::IsNullOrWhiteSpace($catalogValue)){return $null}
      return [pscustomobject]@{Instance=$hostValue.Trim();Catalog=$catalogValue.Trim()}
    }finally{$entry.Dispose()}
  }finally{$base.Dispose()}
}
$web=Get-Content -LiteralPath $WebConfig -Raw | ConvertFrom-Json
$sub=[int](Read-MuField $SubConfig 'ServerCode')
$port=[int](Read-MuField $SubConfig 'ServerPort')
$game=@($web.gameServers|Where-Object {$_.port -eq $port -and $_.host -eq $web.connectServerHost})
$matchesSub=($sub -eq 20 -and $port -eq 55901 -and $game.Count -eq 1 -and $web.connectServerHost -eq '160.30.161.189' -and $web.connectServerPort -eq 44405)
$joinPort=([int](Read-MuField $SubConfig 'JoinServerUdpPort') -eq [int](Read-MuField $JoinConfig 'TCP_PORT'))
$dataPort=([int](Read-MuField $SubConfig 'DataServerUdpPort') -eq [int](Read-MuField $DataConfig 'TCP_PORT'))
$loopback=@('127.0.0.1','localhost','::1')
$localServices=($loopback -contains (Read-MuField $SubConfig 'JoinServerAddress') -and $loopback -contains (Read-MuField $SubConfig 'DataServerAddress'))
$joinDsn=Read-MuField $JoinConfig 'ODBC'
$dataDsn=Read-MuField $DataConfig 'ODBC'
$target='UNVERIFIED'
if($localServices){
  $join=Get-MuSystemDsn $joinDsn
  $data=Get-MuSystemDsn $dataDsn
  if($join -and $data){
    if($join.Instance -eq $data.Instance -and $join.Catalog -ceq $data.Catalog){$target='SAME_CONFIGURED_TARGET'}
    else{$target='DIFFERENT_CONFIGURED_TARGETS'}
  }
}
[pscustomobject]@{
 WebSubPK=$matchesSub
 JoinServerPortMatches=$joinPort
 DataServerPortMatches=$dataPort
 LocalJoinAndData=$localServices
 SameDsnName=($joinDsn -eq $dataDsn)
 SqlTargetFrom32BitSystemDsn=$target
 LiveSqlTested=$false
}
