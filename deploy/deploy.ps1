<#
  Uploads the store to your server and installs/updates it there.

  First time (sets up HTTPS for your domain):
    powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1 -Server root@YOUR_SERVER_IP -Domain shop.example.com

  Later updates (after you change the code or prices):
    powershell -ExecutionPolicy Bypass -File deploy\deploy.ps1 -Server root@YOUR_SERVER_IP

  Your server's .env (keys) and data\ (orders) are never uploaded or overwritten.
#>
param(
  [Parameter(Mandatory = $true)][string]$Server,
  [string]$Domain = ''
)
$ErrorActionPreference = 'Stop'

if ($Domain -and $Domain -notmatch '^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$') { throw "Not a valid domain: $Domain" }
if ($Server -notmatch '^[A-Za-z0-9._-]+@[A-Za-z0-9.:-]+$') { throw "Use the form user@server, e.g. root@203.0.113.10" }

$root = Split-Path -Parent $PSScriptRoot
$pkg = Join-Path $env:TEMP 'topup-deploy.tgz'
$tar = Join-Path $env:SystemRoot 'System32\tar.exe'
if (-not (Test-Path $tar)) { $tar = 'tar' }

Write-Host '==> Packing the project'
Push-Location $root
try {
  & $tar --format ustar -czf $pkg --exclude=./node_modules --exclude=./data --exclude=./backups --exclude=./browsers --exclude=./.env --exclude=./.claude --exclude=*.tgz .
  if ($LASTEXITCODE -ne 0) { throw 'Packing failed' }
} finally { Pop-Location }

Write-Host "==> Uploading to $Server"
scp $pkg "${Server}:/tmp/topup-deploy.tgz"
if ($LASTEXITCODE -ne 0) { throw 'Upload failed (check the server address and your SSH login)' }
Remove-Item $pkg

Write-Host '==> Installing on the server (the first time takes a few minutes)'
$cmd = "mkdir -p /opt/topup && tar -xzf /tmp/topup-deploy.tgz -C /opt/topup && rm -f /tmp/topup-deploy.tgz && sed -i 's/\r//' /opt/topup/deploy/*.sh && bash /opt/topup/deploy/install.sh $Domain"
ssh $Server $cmd
if ($LASTEXITCODE -ne 0) { throw 'Install on the server failed: see the messages above' }

Write-Host ''
Write-Host 'Done.'
