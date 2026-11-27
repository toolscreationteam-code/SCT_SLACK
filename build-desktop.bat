@echo off
echo ========================================================
echo   AVK Workspace - Building Windows Desktop Software (.exe)
echo ========================================================
echo.

echo 1. Building Web Client...
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Web client build failed!
    pause
    exit /b %errorlevel%
)

echo.
echo 2. Cleaning old SCT desktop builds...
if exist "dist-electron\SCT-Slack-*.exe*" del /q "dist-electron\SCT-Slack-*.exe*"
if exist "public\download\SCT-Slack-*.exe" del /q "public\download\SCT-Slack-*.exe"
if exist "client\public\download\SCT-Slack-*.exe" del /q "client\public\download\SCT-Slack-*.exe"
if exist "client\dist\download\SCT-Slack-*.exe" del /q "client\dist\download\SCT-Slack-*.exe"

echo.
echo 3. Packaging Desktop Installer and Portable (.exe)...
call npx electron-builder --win nsis portable
if %errorlevel% neq 0 (
    echo [ERROR] Electron packaging failed!
    pause
    exit /b %errorlevel%
)

echo.
echo 4. Copying to AVK-Desktop and download directories...
if not exist "AVK-Desktop" mkdir "AVK-Desktop"
if not exist "public\download" mkdir "public\download"
if not exist "client\dist\download" mkdir "client\dist\download"

copy /y "dist-electron\AVK-Workspace-Setup.exe" "AVK-Desktop\AVK-Workspace-Setup.exe"
copy /y "dist-electron\AVK-Workspace-Portable.exe" "AVK-Desktop\AVK-Workspace-Portable.exe"

copy /y "dist-electron\AVK-Workspace-Setup.exe" "public\download\AVK-Workspace-Setup.exe"
copy /y "dist-electron\AVK-Workspace-Setup.exe" "public\download\AVK-Workspace-Windows.exe"
copy /y "dist-electron\AVK-Workspace-Portable.exe" "public\download\AVK-Workspace-Portable.exe"

copy /y "dist-electron\AVK-Workspace-Setup.exe" "client\dist\download\AVK-Workspace-Setup.exe"
copy /y "dist-electron\AVK-Workspace-Setup.exe" "client\dist\download\AVK-Workspace-Windows.exe"
copy /y "dist-electron\AVK-Workspace-Portable.exe" "client\dist\download\AVK-Workspace-Portable.exe"

echo.
echo ========================================================
echo   SUCCESS! AVK Workspace Desktop Software is ready!
echo   Folder:    AVK-Desktop\
echo   Setup:     AVK-Desktop\AVK-Workspace-Setup.exe
echo   Portable:  AVK-Desktop\AVK-Workspace-Portable.exe
echo ========================================================
pause
