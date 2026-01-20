@echo off
echo ==========================================
echo   GAZDA POS - SZOLGALTATASOK UJRAINDITASA
echo ==========================================
echo.
echo 1. Hatterben futo folyamatok leallitasa...
taskkill /F /IM node.exe /T 2>nul
echo.
echo 2. Varakozas a leallitasra...
timeout /t 2 >nul
echo.
echo 3. Szolgaltatasok (Szerver + Print Agent) inditasa...
echo    (A "start_background.vbs" hivasa...)
cscript //nologo "%~dp0start_background.vbs"
echo.
echo KESZ! Minden szolgaltatas ujraindult a hatterben.
echo Ez az ablak magatol bezarul.
timeout /t 5
