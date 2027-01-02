@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ======================================================
echo   Thiep Cuoi Online - Non La Che Duyen
echo   Dang khoi dong may chu cuc bo tai http://localhost:8080
echo   Nhan Ctrl + C de tat may chu.
echo ======================================================
start "" "http://localhost:8080"
python -m http.server 8080
pause
