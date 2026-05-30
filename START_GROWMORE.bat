@echo off
title GrowMore Alpha — Auto Starter
color 0A

echo.
echo  =========================================
echo   GROWMORE ALPHA — Starting All Services
echo  =========================================
echo.

REM Kill any old instances
taskkill /f /im "python.exe" /fi "WINDOWTITLE eq GrowMore Backend*" >nul 2>&1
taskkill /f /im "node.exe" /fi "WINDOWTITLE eq GrowMore Frontend*" >nul 2>&1

echo  [1/2] Starting Backend API (port 8000)...
start "GrowMore Backend" cmd /k "title GrowMore Backend && cd /d c:\Users\ompra\Desktop\Grow_More_Scanner\backend && c:\Users\ompra\Desktop\Grow_More_Scanner\venv\Scripts\python.exe -m uvicorn app.main:app --port 8000 --log-level info"

echo  Waiting 8 seconds for backend to initialize...
timeout /t 8 /nobreak >nul

echo  [2/2] Starting Frontend (port 3000)...
start "GrowMore Frontend" cmd /k "title GrowMore Frontend && cd /d c:\Users\ompra\Desktop\Grow_More_Scanner\frontend && npm run dev"

echo  Waiting 10 seconds for frontend to compile...
timeout /t 10 /nobreak >nul

echo.
echo  =========================================
echo   ALL SERVICES RUNNING!
echo  =========================================
echo   Backend:   http://localhost:8000
echo   API Docs:  http://localhost:8000/docs
echo   Frontend:  http://localhost:3000
echo  =========================================
echo.
echo   Data auto-fetches at 4:00 PM IST daily!
echo   Keep this window open while using app.
echo.
start "" "http://localhost:3000"
pause
