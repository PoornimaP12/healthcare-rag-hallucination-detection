@echo off
echo ============================================================
echo Launching Healthcare RAG System (Backend + Frontend)...
echo ============================================================

start "Healthcare RAG Backend (FastAPI)" cmd /c "%~dp0start_backend.bat"

timeout /t 3 >nul

start "Healthcare RAG Frontend (Next.js)" cmd /c "%~dp0start_frontend.bat"

echo.
echo Both servers have been launched in separate windows!
echo Backend:  http://localhost:8000
echo Frontend: http://localhost:3000
echo API Docs: http://localhost:8000/docs
echo.
pause
