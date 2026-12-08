@echo off
rem Double-click to preview the site at http://localhost:8765
rem Keep this window open while you look at the site; close it to stop.
cd /d "%~dp0"
start "" "http://localhost:8765/"
"C:\Program Files\Python314\python.exe" -m http.server 8765
pause
