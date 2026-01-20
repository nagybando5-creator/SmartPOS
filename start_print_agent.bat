@echo off
echo ==========================================
echo   GAZDA POS - Print Agent (ESC/POS)
echo ==========================================
echo.
echo Kotelezo: ELCOM RP80US (vagy kompatibilis) blokknyomtato USB-n
echo.
echo 1. Modujok telepitese...
cd /d "%~dp0print-agent"
call npm install
echo.
echo 2. Nyomtato keresese es Print Agent inditas...
echo Ha hibat latsz, ellenorizd, hogy a nyomtato be van-e dugva USB-re!
echo.
node server.js
pause
