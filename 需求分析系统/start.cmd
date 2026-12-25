@echo off
cd /d "%~dp0"
if not exist node_modules\electron\dist\electron.exe (
 call npm.cmd install
 if errorlevel 1 goto fail
)
call npm.cmd start
if not errorlevel 1 exit /b 0
:fail
pause
