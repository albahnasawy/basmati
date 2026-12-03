param(
    [Parameter(Mandatory = $true)]
    [string]$IdentityName,

    [Parameter(Mandatory = $true)]
    [string]$Publisher,

    [string]$PublisherDisplayName = "Ahmed Al-Bahnasawy- Right Advisor"
)

$ErrorActionPreference = "Stop"

$pkgPath = "d:\Zkteco K14\frontend\package.json"
$pkg = Get-Content $pkgPath -Raw -Encoding UTF8 | ConvertFrom-Json

$pkg.build.appx.identityName = $IdentityName.Trim()
$pkg.build.appx.publisher = $Publisher.Trim()
$pkg.build.appx.publisherDisplayName = $PublisherDisplayName.Trim()

$jsonOut = $pkg | ConvertTo-Json -Depth 10
[System.IO.File]::WriteAllText($pkgPath, $jsonOut + "`n", (New-Object System.Text.UTF8Encoding($false)))

Write-Host "Updated frontend/package.json with Partner Center MSIX Identity:" -ForegroundColor Cyan
Write-Host "  identityName         = $($pkg.build.appx.identityName)"
Write-Host "  publisher            = $($pkg.build.appx.publisher)"
Write-Host "  publisherDisplayName = $($pkg.build.appx.publisherDisplayName)"

Set-Location "d:\Zkteco K14\frontend"
npm run dist:msix

Write-Host "`nGenerated MSIX/AppX package(s) in d:\Zkteco K14\release\:" -ForegroundColor Green
Get-ChildItem "d:\Zkteco K14\release" -Filter *.appx | Select-Object Name, Length, LastWriteTime | Format-Table -AutoSize
