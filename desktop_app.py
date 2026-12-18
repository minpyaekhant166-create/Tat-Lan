import os, sys, threading, time, subprocess, socket, traceback, ctypes, shutil
from pathlib import Path
import urllib.request

def main():
    data = Path(os.environ.get('LOCALAPPDATA', str(Path.home()))) / 'TatLan'
    data.mkdir(parents=True, exist_ok=True)
    os.environ.setdefault('TATLAN_DB', str(data / 'tatlan.db'))
    os.environ.setdefault('HF_HOME', str(data / 'models'))
    config = Path(sys.executable if getattr(sys,"frozen",False) else __file__).resolve().parent / "server_url.txt"
    if config.exists() and config.read_text(encoding="utf-8").strip():
        url=config.read_text(encoding="utf-8").strip()
        if not url.startswith("https://"): raise ValueError("Cloud URL must use HTTPS")
        import webview
        webview.create_window("TatLan",url,width=1200,height=800,min_size=(400,600))
        webview.start(gui="edgechromium",private_mode=False,storage_path=str(data/"webview"))
        return
    def online(url):
        try:
            with urllib.request.urlopen(url, timeout=1) as r: return r.status == 200
        except Exception: return False
    if not online('http://127.0.0.1:11434/api/tags'):
        exe = shutil.which('ollama') or str(Path(os.environ.get('LOCALAPPDATA','')) / 'Programs/Ollama/ollama.exe')
        if Path(exe).is_file():
            subprocess.Popen([exe,'serve'], creationflags=0x08000000, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    import uvicorn, webview
    from backend.main import app
    sock = socket.socket(); sock.bind(('127.0.0.1',0)); sock.listen(128)
    url = 'http://127.0.0.1:%d' % sock.getsockname()[1]
    server = uvicorn.Server(uvicorn.Config(app, log_config=None, access_log=False))
    thread = threading.Thread(target=lambda: server.run(sockets=[sock]),daemon=True); thread.start()
    try:
        for _ in range(150):
            if online(url): break
            time.sleep(.2)
        else: raise RuntimeError('Backend failed to start')
        webview.create_window('TatLan',url,width=1200,height=800,min_size=(400,600))
        webview.start(gui='edgechromium',private_mode=False,storage_path=str(data/'webview'))
    finally:
        server.should_exit=True; thread.join(timeout=5); sock.close()

if __name__ == '__main__':
    try: main()
    except Exception:
        msg=traceback.format_exc()
        data=Path(os.environ.get('LOCALAPPDATA',str(Path.home())))/'TatLan'; data.mkdir(parents=True,exist_ok=True)
        (data/'error.log').write_text(msg,encoding='utf-8')
        ctypes.windll.user32.MessageBoxW(None,'TatLan could not start. See '+str(data/'error.log'),'TatLan',16)
