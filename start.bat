@echo off
title Basmati Pro - ZKTeco K14
cd /d "%~dp0frontend"
if not exist "dist\index.html" (
    echo Building frontend for first launch...
    call npm run build
)
start "" "node_modules\electron\dist\electron.exe" .
