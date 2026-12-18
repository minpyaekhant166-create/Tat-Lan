@echo off
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python 3.11 or 3.12 first. & pause & exit /b 1)
where ollama >nul 2>nul || (echo Install Ollama from https://ollama.com/download first. & pause & exit /b 1)
if not exist venv\Scripts\python.exe python -m venv venv
if errorlevel 1 goto fail
if not exist venv\tatlan-installed.flag (
 venv\Scripts\python.exe -m pip install -r backend\requirements.txt
 if errorlevel 1 goto fail
 echo ready>venv\tatlan-installed.flag
)
ollama list >nul 2>nul
if errorlevel 1 (
 start "Ollama" /min ollama serve
 timeout /t 5 /nobreak >nul
)
ollama show qwen2.5:3b >nul 2>nul
if errorlevel 1 ollama pull qwen2.5:3b
if errorlevel 1 goto fail
start "" powershell -NoProfile -Command "Start-Sleep -Seconds 4; Start-Process 'http://127.0.0.1:8000'"
venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
:fail
pause

