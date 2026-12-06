$ErrorActionPreference = 'Stop'
$running = Get-NetTCPConnection -LocalPort 4173 -State Listen -ErrorAction SilentlyContinue
if (-not $running) {
  Start-Process -FilePath 'node.exe' -ArgumentList 'server.cjs' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden
  Start-Sleep -Milliseconds 800
}
Start-Process 'http://localhost:4173'
