@echo off
cd /d D:\your-music
C:\nvm4w\nodejs\npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort 1>> D:\your-music\.codex-runtime\vite.out.log 2>> D:\your-music\.codex-runtime\vite.err.log
