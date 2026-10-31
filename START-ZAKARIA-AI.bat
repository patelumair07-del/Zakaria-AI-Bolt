@echo off
setlocal
cd /d "%~dp0"
echo.
echo  Zakaria AI - local development launcher
echo  --------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is not installed. Install Node.js 22 LTS, then run this file again.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm was not found. Reinstall Node.js 22 LTS with npm included.
  pause
  exit /b 1
)
echo Checking and installing project dependencies. This needs internet access.
call npm ci
if errorlevel 1 (
  echo.
  echo ERROR: Dependency installation failed. Check your internet connection and try again.
  echo No application deployment or online service changes have been made.
  pause
  exit /b 1
)
echo.
echo Starting Zakaria AI at http://localhost:5173
 echo Chat is in clearly labelled demo mode unless Supabase is configured.
 echo Press Ctrl+C to stop the local development server.
call npm run dev -- --host 127.0.0.1
