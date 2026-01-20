@echo off
echo ==========================================
echo   GazdaPOS - Automatikus Inditas Beallitasa
echo ==========================================
echo.
echo Ez a script letrehoz egy parancsikont a Windows Inditopultban.
echo Igy a Szerver es a Nyomtato modul automatikusan elindul a Windows-zal.
echo.

set "SCRIPT_PATH=%~dp0start_background.vbs"
set "SHORTCUT_PATH=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\GazdaPOS_Start.lnk"

echo Forras: %SCRIPT_PATH%
echo Cel: %SHORTCUT_PATH%
echo.

powershell -Command "$s=(New-Object -COM WScript.Shell).CreateShortcut('%SHORTCUT_PATH%');$s.TargetPath='%SCRIPT_PATH%';$s.WorkingDirectory='%~dp0';$s.Save()"

if exist "%SHORTCUT_PATH%" (
    echo [OK] SIKERES TELEPITES!
    echo A kovetkezo ujrainditaskor mar magatol indulni fog.
    echo.
    echo Most elinditom neked probaleppen...
    start "" "%SCRIPT_PATH%"
) else (
    echo [HLBA] Nem sikerult letrehozni a parancsikont.
)

pause
