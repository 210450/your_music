@echo off
cd /d D:\your-music
C:\nvm4w\nodejs\node.exe src/server/index.js 1>> D:\your-music\.codex-runtime\local-backend.out.log 2>> D:\your-music\.codex-runtime\local-backend.err.log
