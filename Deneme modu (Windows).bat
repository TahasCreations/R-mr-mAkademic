@echo off
chcp 65001 >nul
cd /d "%~dp0"
set TEZ_MOCK=1
node server.js
pause
