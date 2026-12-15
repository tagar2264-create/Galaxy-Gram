@echo off
cd /d "%~dp0"
echo Установка зависимостей...
call npm install
echo Запуск сервера...
node server.js
pause