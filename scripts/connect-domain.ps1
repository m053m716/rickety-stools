[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$domainName = 'ricketystools.com'
$tunnelId = 'e8f0d8a3-af0d-4624-a4aa-fbe0e48b83d5'
$cloudflaredCommand = (Get-Command cloudflared -ErrorAction Stop).Source
$certificateDirectory = Join-Path $env:USERPROFILE '.cloudflared'
$defaultCertificate = Join-Path $certificateDirectory 'cert.pem'
$domainCertificate = Join-Path $certificateDirectory 'cert-ricketystools.pem'

function Read-TunnelCertificateMetadata([string] $certificatePath) {
    $certificateText = Get-Content -LiteralPath $certificatePath -Raw
    $certificateBlock = [regex]::Match($certificateText, '(?s)-----BEGIN ARGO TUNNEL TOKEN-----\s*(.*?)\s*-----END ARGO TUNNEL TOKEN-----')
    if (!$certificateBlock.Success) { throw 'Unrecognized Cloudflare certificate format.' }
    return [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(($certificateBlock.Groups[1].Value -replace '\s', ''))) | ConvertFrom-Json
}

if (!(Test-Path -LiteralPath $domainCertificate)) {
    $backupCertificate = Join-Path $certificateDirectory ('cert-original-' + [guid]::NewGuid().ToString('N') + '.pem')
    $hadOriginal = Test-Path -LiteralPath $defaultCertificate
    if ($hadOriginal) {
        Move-Item -LiteralPath $defaultCertificate -Destination $backupCertificate
    }
    try {
        Write-Host "In the browser Cloudflare opens, authorize $domainName (not murphylab.net)."
        & $cloudflaredCommand tunnel login
        if ($LASTEXITCODE -ne 0 -or !(Test-Path -LiteralPath $defaultCertificate)) {
            throw 'Cloudflare login did not create a certificate. Your original certificate will be restored.'
        }
        Move-Item -LiteralPath $defaultCertificate -Destination $domainCertificate
    }
    finally {
        if ($hadOriginal) {
            if (Test-Path -LiteralPath $defaultCertificate) {
                throw "Could not restore the original certificate because cert.pem exists. Original is safely saved at $backupCertificate."
            }
            Move-Item -LiteralPath $backupCertificate -Destination $defaultCertificate
        }
    }
}

try {
    $domainMetadata = Read-TunnelCertificateMetadata $domainCertificate
    $requestHeaders = @{ Authorization = 'Bearer ' + $domainMetadata.apiToken }
    $zoneResponse = Invoke-RestMethod -Uri ('https://api.cloudflare.com/client/v4/zones/' + $domainMetadata.zoneID) -Headers $requestHeaders
    if (!$zoneResponse.success -or $zoneResponse.result.name -ne $domainName) {
        throw "The saved certificate does not authorize $domainName. Rename $domainCertificate and rerun this helper, choosing the correct domain."
    }
    if (Test-Path -LiteralPath $defaultCertificate) {
        $originalMetadata = Read-TunnelCertificateMetadata $defaultCertificate
        if ($originalMetadata.accountID -ne $domainMetadata.accountID) {
            throw 'The domain and original tunnel certificates belong to different Cloudflare accounts. The DNS zone and tunnel must belong to the same account.'
        }
    }
    Write-Host "Verified certificate for $domainName. Updating its root and www DNS records."
    foreach ($hostnameToRoute in @($domainName, ('www.' + $domainName))) {
        & $cloudflaredCommand tunnel --origincert $domainCertificate route dns --overwrite-dns $tunnelId $hostnameToRoute
        if ($LASTEXITCODE -ne 0) { throw "DNS update failed for $hostnameToRoute. See the Cloudflare CLI output above." }
        $dnsResponse = Invoke-RestMethod -Uri ('https://api.cloudflare.com/client/v4/zones/' + $domainMetadata.zoneID + '/dns_records?name=' + $hostnameToRoute) -Headers $requestHeaders
        $expectedTarget = $tunnelId + '.cfargotunnel.com'
        $verifiedRecords = @($dnsResponse.result | Where-Object { $_.name -eq $hostnameToRoute -and $_.type -eq 'CNAME' -and $_.content -eq $expectedTarget -and $_.proxied })
        if (!$dnsResponse.success -or $verifiedRecords.Count -ne 1) { throw "Could not verify the DNS record for $hostnameToRoute." }
        Write-Host "Verified: $hostnameToRoute -> $expectedTarget (proxied)"
    }
    Write-Host 'DNS configuration complete. Keep your Bun server and tunnel running.'
    Write-Host "The separate domain certificate is saved at $domainCertificate."
}
finally {
    Remove-Variable domainMetadata, originalMetadata, requestHeaders -ErrorAction SilentlyContinue
}
