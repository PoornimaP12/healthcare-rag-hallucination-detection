@echo off
setlocal
echo ============================================================
echo Starting Healthcare RAG - NEW SEPARATE UI (v2)
echo Running on Port: 3001 (Port 3000 remains untouched for UI 1)
echo URL: http://localhost:3001/new-ui
echo ============================================================

set PORT=3001
cd /d "%~dp0frontend"

if not exist ".env.local" (
    echo [.env.local] not found. Copying from .env.local.example...
    copy .env.local.example .env.local
)

if not exist "node_modules" (
    echo Installing node dependencies...
    call npm install
)

if not exist ".next\BUILD_ID" (
    echo Building production bundle...
    call npm run build
)

echo.
echo Launching browser to New UI: http://localhost:%PORT%/new-ui ...
start http://localhost:%PORT%/new-ui

echo.
echo Starting Next.js server on http://localhost:%PORT% ...
call npx next start --port %PORT%
pause
