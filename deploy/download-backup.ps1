<#
  Downloads the newest daily backup of the orders database into a "backups" folder here.
    powershell -ExecutionPolicy Bypass -File deploy\download-backup.ps1 -Server root@YOUR_SERVER_IP
#>
param([Parameter(Mandatory = $true)][string]$Server)
$ErrorActionPreference = 'Stop'
if ($Server -notmatch '^[A-Za-z0-9._-]+@[A-Za-z0-9.:-]+$') { throw "Use the form user@server, e.g. root@203.0.113.10" }

$latest = (ssh $Server "ls -1t /opt/topup/backups/store-*.db 2>/dev/null | head -n 1").Trim()
if (-not $latest) { throw 'No backups on the server yet (the first one is made overnight).' }

$dest = Join-Path (Split-Path -Parent $PSScriptRoot) 'backups'
New-Item -ItemType Directory -Force $dest | Out-Null
scp "${Server}:$latest" $dest
if ($LASTEXITCODE -ne 0) { throw 'Download failed' }
Write-Host "Saved $(Split-Path -Leaf $latest) to $dest"
