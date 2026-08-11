@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
set "LAN_IP="
set "LAN_IP_FALLBACK="
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do (
    for /f "tokens=* delims= " %%b in ("%%a") do (
        if not defined LAN_IP (
            set "LAN_IP_FALLBACK=%%b"
            echo %%b | findstr /b /c:"192.168." >nul && set "LAN_IP=%%b"
        )
    )
)
if not defined LAN_IP set "LAN_IP=!LAN_IP_FALLBACK!"
echo RESULT: LAN_IP=!LAN_IP!
