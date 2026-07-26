@echo off
rem 启动 Your Music 开发服务器;输出同时记录到 dev-log.txt
cd /d "%~dp0"
start "" cmd /c "timeout /t 12 >nul & start http://localhost:5173"
powershell -NoProfile -ExecutionPolicy Bypass -Command "npm run dev 2>&1 | Tee-Object -FilePath dev-log.txt"
echo.
echo ================ 服务器已退出 ================
pause
