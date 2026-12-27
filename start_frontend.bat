@echo off
echo ============================================================
echo Starting Healthcare RAG Next.js Frontend...
echo ============================================================

cd /d "%~dp0frontend"

if not exist ".env.local" (
    echo [.env.local] not found. Copying from .env.local.example...
    copy .env.local.example .env.local
)

if not exist "node_modules" (
    echo Installing node dependencies...
    call npm install
)

echo.
echo Launching Next.js development server on http://localhost:3000 ...
call npm run dev
pause
