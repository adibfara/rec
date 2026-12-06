@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel%==0 (
  node "%~dp0serve.js" --open
  goto :eof
)

where python >nul 2>nul
if %errorlevel%==0 (
  echo Node.js not found. Falling back to Python HTTP server at http://localhost:3000
  start "" "http://localhost:3000"
  python -m http.server 3000 --bind 127.0.0.1
  goto :eof
)

echo Could not find Node.js or Python in PATH.
echo Install Node.js from https://nodejs.org/ and run this file again.
pause
