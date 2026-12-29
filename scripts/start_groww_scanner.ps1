# Private personal Groww data bridge launcher for Windows.
# IMPORTANT: No order placement. Do not share this Groww access token.
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "Python 3.10+ is required. Install Python on your own computer first." -ForegroundColor Yellow
    exit 1
}

Write-Host ""
Write-Host "TradeIQ AI — PRIVATE Groww scanner" -ForegroundColor Cyan
Write-Host "This runs only on your own PC and sends NO stock orders." -ForegroundColor Yellow
Write-Host "A Groww paid market-data API subscription and current access token are required."
Write-Host "Never share your token or enter it on the public TradeIQ website."
Write-Host ""

$secret = Read-Host "Enter your current Groww access token (input hidden)" -AsSecureString
$ptr = [IntPtr]::Zero
try {
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
    $env:GROWW_ACCESS_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr)
} finally {
    if ($ptr -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    }
}
try {
    Write-Host "Opening local scanner at http://127.0.0.1:8765/feed" -ForegroundColor Cyan
    python scripts/groww_private_bridge.py --max-symbols 500
} finally {
    Remove-Item Env:GROWW_ACCESS_TOKEN -ErrorAction SilentlyContinue
    Write-Host "Groww token removed from this PowerShell process." -ForegroundColor Yellow
}
