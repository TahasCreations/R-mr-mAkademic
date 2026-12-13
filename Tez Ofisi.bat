@echo off
rem Tez Ofisi: ilk calistirmada kurar (Node.js kontrolu, masaustu kisayolu), sonra uygulamayi acar.
rem Sonraki seferlerde masaustundeki "Tez Ofisi" simgesini kullanabilirsiniz.
setlocal
cd /d "%~dp0"
title Tez Ofisi

where node >nul 2>nul
if errorlevel 1 goto nodeyok

:devam
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0uygulama\kisayol.ps1" >nul 2>nul
start "" wscript.exe "%~dp0uygulama\baslat.vbs"
exit /b 0

:nodeyok
echo.
echo  Tez Ofisi icin Node.js gerekli, bu bilgisayarda bulunamadi.
echo.
where winget >nul 2>nul
if errorlevel 1 goto elle
choice /c EH /m " Node.js simdi otomatik kurulsun mu? (E = Evet, H = Hayir)"
if errorlevel 2 goto elle
winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
set "PATH=%PATH%;%ProgramFiles%\nodejs"
where node >nul 2>nul
if errorlevel 1 goto yeniden
goto devam

:yeniden
echo.
echo  Kurulum tamamlandi. Bu pencereyi kapatip "Tez Ofisi.bat" dosyasini tekrar calistirin.
pause
exit /b 0

:elle
echo  https://nodejs.org adresinden LTS surumunu kurun, sonra "Tez Ofisi.bat" dosyasini tekrar calistirin.
start "" https://nodejs.org
pause
exit /b 0
