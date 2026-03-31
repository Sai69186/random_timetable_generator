@echo off
echo Starting MongoDB Service...
echo.
echo Please run this file as Administrator (Right-click -> Run as administrator)
echo.
net start MongoDB
echo.
if %errorlevel% equ 0 (
    echo ✅ MongoDB started successfully!
) else (
    echo ❌ Failed to start MongoDB
    echo.
    echo Possible solutions:
    echo 1. Run this file as Administrator
    echo 2. Check if MongoDB is installed
    echo 3. Use MongoDB Compass to start MongoDB manually
)
echo.
pause
