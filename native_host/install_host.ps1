$ErrorActionPreference = "Stop"

Write-Host "============================================================"
Write-Host "YouTube Downloader Native Host installer"
Write-Host "============================================================"
Write-Host ""
Write-Host "First load the extension folder in chrome://extensions"
Write-Host "and copy the extension ID."
Write-Host ""

$extId = Read-Host "Paste extension ID"

if ([string]::IsNullOrWhiteSpace($extId)) {
    throw "Extension ID was not provided."
}

$py = Get-Command py -ErrorAction SilentlyContinue
if (-not $py) {
    throw 'Python launcher "py" was not found.'
}

Write-Host ""
Write-Host "Installing/updating PyInstaller..."
& py -m pip install -U pyinstaller
if ($LASTEXITCODE -ne 0) {
    throw "Failed to install PyInstaller."
}

Write-Host ""
Write-Host "Building native_host.exe..."
Push-Location $PSScriptRoot
try {
    & py -m PyInstaller --onefile --noconsole --clean --name native_host native_host.py
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to build native_host.exe."
    }

    $hostDir = Join-Path $env:LOCALAPPDATA "YouTubeDownloaderNativeHost"
    New-Item -ItemType Directory -Force -Path $hostDir | Out-Null

    $exeSource = Join-Path $PSScriptRoot "dist\native_host.exe"
    $exeTarget = Join-Path $hostDir "native_host.exe"
    Copy-Item -Force $exeSource $exeTarget

    $manifestPath = Join-Path $hostDir "com.asaptolya.youtube_downloader.json"

    $manifest = @{
        name = "com.asaptolya.youtube_downloader"
        description = "Local yt-dlp bridge for Chrome"
        path = $exeTarget
        type = "stdio"
        allowed_origins = @("chrome-extension://$extId/")
    }

    $manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $manifestPath -Encoding UTF8

    $regPath = "HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.asaptolya.youtube_downloader"
    New-Item -Force -Path $regPath | Out-Null
    Set-ItemProperty -Path $regPath -Name "(default)" -Value $manifestPath

    Write-Host ""
    Write-Host "============================================================"
    Write-Host "Installed successfully."
    Write-Host "Close ALL Chrome windows, then open Chrome again."
    Write-Host "============================================================"
}
finally {
    Pop-Location
}

Read-Host "Press Enter to close"
