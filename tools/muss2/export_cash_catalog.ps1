param(
 [Parameter(Mandatory=$true)][string]$GameServerData,
 [Parameter(Mandatory=$true)][ValidatePattern('^\d+\.\d{4}\.\d{3}$')][string]$Version,
 [Parameter(Mandatory=$true)][string]$OutputDirectory,
 [string]$ClientCatalogDirectory
)
$ErrorActionPreference='Stop'
$packagePath=Join-Path $GameServerData 'CashShop\CashShopPackage.txt'
$productPath=Join-Path $GameServerData 'CashShop\CashShopProduct.txt'
function Read-NumericRows([string]$Path,[int]$Columns){
 $result=New-Object 'System.Collections.Generic.List[object]'
 foreach($line in [IO.File]::ReadAllLines((Resolve-Path -LiteralPath $Path).Path)){
  $text=($line -split '//',2)[0].Trim()
  if(-not$text -or $text -eq 'end'){continue}
  $cells=@($text -split '\s+')
  if($cells.Count -ne $Columns){throw "Unexpected column count in $Path"}
  $numbers=@();foreach($cell in $cells){$value=0L;if(-not[long]::TryParse($cell,[ref]$value)){throw "Invalid number in $Path"};$numbers+=$value}
  $result.Add($numbers)
 }
 return ,$result
}
$packages=Read-NumericRows $packagePath 27
$products=Read-NumericRows $productPath 19
$target=Join-Path ([IO.Path]::GetFullPath($OutputDirectory)) $Version
if(Test-Path -LiteralPath $target){throw 'Output version already exists. Use a new output directory and review before replacing the served catalog.'}
$names=@{};$giftFlags=@{}
if($ClientCatalogDirectory){
 foreach($line in [IO.File]::ReadAllLines((Join-Path $ClientCatalogDirectory 'IBSPackage.txt'))){
  $r=$line.Trim() -split '@';if($r.Count -eq 27){$names[$r[2]]=$r[3];$giftFlags[$r[2]]=$r[9]}
 }
}
$packText=New-Object 'System.Collections.Generic.List[string]'
$prodText=New-Object 'System.Collections.Generic.List[string]'
$omitted=New-Object 'System.Collections.Generic.List[object]'
$duplicateMains=@{};foreach($g in ($packages | Group-Object {$_[2]})){if($g.Count -gt 1){$duplicateMains[[string]$g.Name]=$true}}
:packageLoop foreach($r in $packages){
 if($r[2] -lt 0 -or $r[3] -lt 0 -or $r[3] -gt 8191 -or $r[5] -lt 0 -or $r[4] -notin @(0,508,509)){throw 'Invalid server package'}
 $key=[string]$r[2];$name=if($names.ContainsKey($key)){$names[$key]}else{'Vat pham '+[string]$r[3]}
 if($duplicateMains.ContainsKey($key)){$omitted.Add(@{package=$key;reason='Duplicate package main ID in server source'});continue packageLoop}
 $bases=@($r[7..16] | Where-Object {$_ -gt 0});$mains=@($r[17..26] | Where-Object {$_ -gt 0})
 if($bases.Count -eq 0){$omitted.Add(@{package=$key;reason='Package has no products'});continue packageLoop}
 foreach($id in $bases){if(-not@($products | Where-Object {$_[0] -eq $id}).Count){$omitted.Add(@{package=$key;reason="Missing product base $id"});continue packageLoop}}
 foreach($id in $mains){if(-not@($products | Where-Object {$_[1] -eq $id}).Count){$omitted.Add(@{package=$key;reason="Missing product main $id"});continue packageLoop}}
 $currency=if($r[4] -eq 508){'WCoinC'}elseif($r[4] -eq 509){'WCoinP'}else{'Goblin Point'}
 $gift=if($giftFlags.ContainsKey($key)){$giftFlags[$key]}else{'185'}
 $cells=@([string]$r[0],[string]$r[1],$key,$name,'170',[string]$r[5],$name,'','182',$gift,'0','0','177',[string]$bases.Count,$currency,$currency,'181','200','0',(($bases -join '|')+'|'),[string]$r[3],'2',[string]$mains.Count,(($mains -join '|')+'|'),'0',[string]$r[4],'669')
 $packText.Add(($cells -join '@'))
}
foreach($r in $products){
 if($r[0] -lt 0 -or $r[1] -lt 0 -or $r[2] -lt 0 -or $r[3] -lt 0 -or $r[3] -gt 8191){throw 'Invalid server product'}
 $cells=@([string]$r[0],('Vat pham '+[string]$r[3]),'Quantity',[string]$r[17],'EA',[string]$r[2],[string]$r[1],'142','145','1','144','673','518',[string]$r[3],'7','138','680')
 $prodText.Add(($cells -join '@'))
}
New-Item -ItemType Directory -Path $target -Force | Out-Null
$encoding=New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllLines((Join-Path $target 'IBSPackage.txt'),$packText,$encoding)
[IO.File]::WriteAllLines((Join-Path $target 'IBSProduct.txt'),$prodText,$encoding)
$report=@{version=$Version;packageCount=$packText.Count;sourcePackageCount=$packages.Count;productCount=$products.Count;omittedUnsafePackages=@($omitted.ToArray());serverPackageSha256=(Get-FileHash -LiteralPath $packagePath -Algorithm SHA256).Hash;serverProductSha256=(Get-FileHash -LiteralPath $productPath -Algorithm SHA256).Hash;serverFilesModified=$false}
[IO.File]::WriteAllText((Join-Path $target 'export_report.json'),($report | ConvertTo-Json),$encoding)
Write-Host ('Exported '+$target+'. Review names/gift flags, then copy the two catalog files into dist/muss2/shops/'+$Version+'. Server files were read only.')
