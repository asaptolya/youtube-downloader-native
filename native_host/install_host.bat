@echo off
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0install_host.ps1"
if errorlevel 1 (
  echo.
  echo Installation failed.
  pause
)
