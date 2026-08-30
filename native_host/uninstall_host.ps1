$ErrorActionPreference = "SilentlyContinue"

$regPath = "HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.asaptolya.youtube_downloader"
Remove-Item -Recurse -Force $regPath

$hostDir = Join-Path $env:LOCALAPPDATA "YouTubeDownloaderNativeHost"
Remove-Item -Recurse -Force $hostDir

Write-Host "Native Messaging Host removed."
Read-Host "Press Enter to close"
