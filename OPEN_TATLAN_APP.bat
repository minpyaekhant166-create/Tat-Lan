@echo off
cd /d "%~dp0"
where python >nul 2>nul || (echo Install Python 3.11 or 3.12 & pause & exit /b 1)
where ollama >nul 2>nul || (echo Install Ollama first & pause & exit /b 1)
if not exist venv\Scripts\python.exe python -m venv venv
if errorlevel 1 goto fail
if not exist venv\tatlan-app-ready.flag (
 venv\Scripts\python.exe -m pip install -r backend\requirements.txt pywebview
 if errorlevel 1 goto fail
 echo ready>venv\tatlan-app-ready.flag
)
ollama list >nul 2>nul || start "Ollama" /min ollama serve
timeout /t 5 /nobreak >nul
ollama show qwen2.5:3b >nul 2>nul || ollama pull qwen2.5:3b
if errorlevel 1 goto fail
venv\Scripts\python.exe desktop_app.py
if errorlevel 1 goto fail
exit /b 0
:fail
pause
