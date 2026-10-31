@echo off
setlocal EnableExtensions
cd /d "%~dp0"
set "REPORT=%~dp0VERIFICATION-REPORT.txt"
set "FAILURES=0"
set "NPM_READY=0"
> "%REPORT%" echo Zakaria AI verification report
>> "%REPORT%" echo Started: %DATE% %TIME%
>> "%REPORT%" echo Folder: %CD%
>> "%REPORT%" echo.
echo.
echo Zakaria AI - verification runner
echo -------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo ERROR: Node.js is missing. Install Node.js 22 LTS and run this file again.
  >> "%REPORT%" echo BLOCKED: Node.js is missing.
  pause
  exit /b 1
)
where npm >nul 2>nul
if errorlevel 1 (
  echo ERROR: npm is missing. Reinstall Node.js 22 LTS with npm included.
  >> "%REPORT%" echo BLOCKED: npm is missing.
  pause
  exit /b 1
)

echo.
echo [1/6] Running all 16 dependency-free source-safety and mocked integration suites...
call npm run verify:offline >> "%REPORT%" 2>&1
if errorlevel 1 (set /a FAILURES+=1& echo FAILED: one or more offline suites.) else echo PASSED: 16 offline suites.

echo.
echo [2/6] Scanning the working tree for local environment files and common secret patterns...
call npm run scan:secrets >> "%REPORT%" 2>&1
if errorlevel 1 (set /a FAILURES+=1& echo FAILED: hand-off secret scan. Inspect the report.) else echo PASSED: heuristic secret scan.

echo.
echo [3/6] Checking the current official live pages (internet required)...
call npm run check:zakaria-live >> "%REPORT%" 2>&1
if errorlevel 1 (set /a FAILURES+=1& echo BLOCKED/FAILED: live-source check. See report.) else echo PASSED: live-source check.

echo.
echo [4/6] Installing locked dependencies (internet required)...
call npm ci >> "%REPORT%" 2>&1
if errorlevel 1 (
  set /a FAILURES+=1
  echo BLOCKED: npm ci. Package-based checks will be skipped; independent checks above have still run.
  >> "%REPORT%" echo BLOCKED: npm ci; package-based checks below were skipped.
) else (
  set "NPM_READY=1"
  echo PASSED: npm ci.
)

if "%NPM_READY%"=="1" (
  echo.
  echo [5/6] Running syntax scan, semantic typecheck, and standard tests...
  call npm run syntax:scan >> "%REPORT%" 2>&1
  if errorlevel 1 (set /a FAILURES+=1& echo FAILED: TypeScript syntax scan.) else echo PASSED: syntax scan.
  call npm run typecheck >> "%REPORT%" 2>&1
  if errorlevel 1 (set /a FAILURES+=1& echo FAILED: typecheck.) else echo PASSED: typecheck.
  call npm test -- --reporter=dot >> "%REPORT%" 2>&1
  if errorlevel 1 (set /a FAILURES+=1& echo FAILED: standard tests.) else echo PASSED: standard tests.
  echo.
  echo [6/6] Creating the production build...
  call npm run build >> "%REPORT%" 2>&1
  if errorlevel 1 (set /a FAILURES+=1& echo FAILED: production build.) else echo PASSED: production build.
) else (
  >> "%REPORT%" echo SKIPPED: syntax scan, typecheck, standard tests, and production build because npm ci did not succeed.
)

>> "%REPORT%" echo.
>> "%REPORT%" echo Finished: %DATE% %TIME%
>> "%REPORT%" echo Counted failed or blocked check groups: %FAILURES%
echo.
if "%FAILURES%"=="0" (echo All attempted check groups passed. Confirm the report includes live and package-based checks before full review.) else (echo Finished with %FAILURES% failed or blocked check groups. Open VERIFICATION-REPORT.txt and share it for follow-up.)
echo Report: %REPORT%
pause
if not "%FAILURES%"=="0" exit /b 1
if not "%NPM_READY%"=="1" exit /b 1
exit /b 0
