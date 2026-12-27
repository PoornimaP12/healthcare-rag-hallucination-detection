@echo off
echo ============================================================
echo Starting Healthcare RAG FastAPI Backend...
echo ============================================================

cd /d "%~dp0backend"

if not exist ".env" (
    echo [.env] not found. Copying from .env.example...
    copy .env.example .env
)

echo Checking Python virtual environment...
if exist ".venv\Scripts\activate.bat" (
    echo Activating existing .venv...
    call .venv\Scripts\activate.bat
) else (
    echo Creating new virtual environment .venv...
    python -m venv .venv
    call .venv\Scripts\activate.bat
    echo Installing requirements...
    pip install -r requirements.txt
)

echo.
echo Launching Uvicorn server on http://localhost:8000 ...
python -m uvicorn app:app --reload --port 8000 --host 0.0.0.0
pause
