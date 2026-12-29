@echo off
chcp 65001 >nul
title MINECRAFT Local Baslatici

set "GAME_DIR=%~dp0"
set "URL=http://127.0.0.1:4175/M%%C4%%B0NECRAFT/index.html"

where node >nul 2>nul
if %errorlevel%==0 (
  echo MINECRAFT yerel sunucusu baslatiliyor...
  start "MINECRAFT Sunucu" /min node "%GAME_DIR%MINECRAFT_SUNUCU.mjs"
  timeout /t 1 /nobreak >nul
  start "" "%URL%"
  echo.
  echo Oyun acildi: %URL%
  echo Iyi oyunlar Steve!
) else (
  echo Node.js bulunamadi, oyun dogrudan tarayicida aciliyor...
  start "" "%GAME_DIR%index.html"
)
exit /b 0
