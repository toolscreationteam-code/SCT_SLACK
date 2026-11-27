@echo off
echo Starting AVK Workspace Desktop App...
if exist "AVK-Desktop\AVK-Workspace-Portable.exe" (
    start "" "AVK-Desktop\AVK-Workspace-Portable.exe"
) else (
    start "" "dist-electron\AVK-Workspace-Portable.exe"
)
exit
