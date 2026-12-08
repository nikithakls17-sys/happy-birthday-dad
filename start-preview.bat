@echo off
rem Double-click to run the site on your computer at http://localhost:8765
rem Uses a built-in local database saved in the .localdb folder. Admin password: "local".
rem Keep this window open while you look at the site; close it to stop.
cd /d "%~dp0"
if not exist node_modules call npm install
set PORT=8765
set PGLITE_DIR=./.localdb
if "%ADMIN_PASSWORD%"=="" set ADMIN_PASSWORD=local
start "" "http://localhost:8765/"
node server\index.js
pause
