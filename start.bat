@echo off
echo ==========================================
echo   AllinPOS - Rendszer Inditasa...
echo ==========================================
echo.
echo 1. Szukseges modulok ellenorzese es telepitese...
call npm install escpos escpos-usb cors
echo.
echo 2. Szerver inditasa...
echo A bongeszoben nyisd meg: http://localhost:8000
echo.
node server.js
pause

