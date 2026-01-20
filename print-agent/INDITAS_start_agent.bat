@echo off
title Gazda POS Print Agent & Billingo Proxy
color 0A
echo ===================================================
echo   GAZDA POS - PRINT AGENT ^& BILLINGO PROXY
echo ===================================================
echo.
echo Elozo futas leallitasa (Port 8080 es 8000 felszabaditasa)...
powershell -Command "try { Stop-Process -Id (Get-NetTCPConnection -LocalPort 8080 -ErrorAction SilentlyContinue).OwningProcess -Force -ErrorAction SilentlyContinue } catch { }"
powershell -Command "try { Stop-Process -Id (Get-NetTCPConnection -LocalPort 8000 -ErrorAction SilentlyContinue).OwningProcess -Force -ErrorAction SilentlyContinue } catch { }"
echo.
echo Inditas folyamatban...
echo.

cd /d "%~dp0"
node server.js
echo.
echo A program leallt (vagy osszeomlott).
echo A hiba uzenet fentebb olvashato.
pause
