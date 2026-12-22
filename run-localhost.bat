@echo off
cd /d "%~dp0"
echo Building SafeSafar production server...
npm run build
if %errorlevel% neq 0 (
    echo Build failed.
    pause
    exit /b %errorlevel%
)
echo Starting SafeSafar production server on localhost...
npm start
