@echo off
setlocal
cd /d "%~dp0"
if not exist buildenv\Scripts\python.exe (
 py -3.11 -m venv buildenv || python -m venv buildenv
)
if errorlevel 1 goto fail
buildenv\Scripts\python.exe -m pip install -r backend\requirements.txt pyinstaller pywebview
if errorlevel 1 goto fail
buildenv\Scripts\python.exe -m PyInstaller --noconfirm --clean --onedir --windowed --name TatLan --icon TatLan.ico --add-data "frontend;frontend" --collect-all faster_whisper --collect-all ctranslate2 --collect-all av --collect-all tokenizers --collect-all webview --collect-all pythonnet --collect-all clr_loader --collect-submodules uvicorn --hidden-import backend.main desktop_app.py
if errorlevel 1 goto fail
echo Build complete: dist\TatLan\TatLan.exe
explorer "%~dp0dist\TatLan"
pause
exit /b 0
:fail
echo Build failed. Send a screenshot of the error above.
pause
exit /b 1
