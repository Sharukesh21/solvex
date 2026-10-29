@echo off
title PhysicsAI Platform Launcher
color 0A

echo.
echo  ================================================================
echo   ⚡  PhysicsAI - TN Board Physics Platform  (Class 6-12)
echo   Tamil Nadu State Board AI Tutor  ^|  Liquid Glass UI
echo  ================================================================
echo.

:: ── Check Docker (optional) ──────────────────────────────────────────
echo [1/5] Checking Docker Desktop (optional - for PostgreSQL/Redis)...
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo       [SKIP] Docker not running. Using SQLite + no cache mode.
) else (
    echo       Docker is running.
    echo [2/5] Starting PostgreSQL + Redis containers...
    docker-compose -f docker-compose.db.yml up -d >nul 2>&1
    timeout /t 3 /nobreak >nul
    echo       Database containers ready.
)

:: ── Knowledge base ingestion (silent) ───────────────────────────────
echo.
echo [3/5] Syncing TN Physics Knowledge Base...
python -m backend.scripts.ingest_tn_physics >nul 2>&1
echo       Knowledge base ready.

:: ── Start FastAPI Backend ────────────────────────────────────────────
echo.
echo [4/5] Starting FastAPI Backend on http://localhost:8000 ...
start "PhysicsAI Backend" /min cmd /c "python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload"
timeout /t 4 /nobreak >nul

:: ── Start Next.js Frontend on port 3001 ────────────────────────────
echo.
echo [5/5] Starting Next.js Frontend on http://localhost:3001 ...
start "PhysicsAI Frontend" /min cmd /c "cd frontend && node node_modules\next\dist\bin\next dev -p 3001"
timeout /t 6 /nobreak >nul

:: ── Open Browser ─────────────────────────────────────────────────────
echo.
echo  ================================================================
echo   Platform is online!
echo.
echo   UI (login here):  http://localhost:3001
echo   Backend API:      http://localhost:8000
echo   API Docs:         http://localhost:8000/api/docs
echo   Admin Login:      kesh58172@gmail.com  /  sha@123
echo  ================================================================
echo.
start http://localhost:3001

echo  Press any key to STOP all services and exit...
pause >nul

:: ── Cleanup ──────────────────────────────────────────────────────────
echo.
echo  Stopping PhysicsAI services...
taskkill /f /fi "WINDOWTITLE eq PhysicsAI Backend*" >nul 2>&1
taskkill /f /fi "WINDOWTITLE eq PhysicsAI Frontend*" >nul 2>&1
docker-compose -f docker-compose.db.yml stop >nul 2>&1
echo  All services stopped. Goodbye!
timeout /t 2 /nobreak >nul
