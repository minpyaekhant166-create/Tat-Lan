TatLan app project (source, not compiled APK/EXE)
Windows: extract, install Python 3.11/3.12 and Ollama, stop old backend, double-click OPEN_TATLAN_APP.bat. WebView2 runtime may be required. Microphone permissions in desktop webview need testing; browser fallback RUN_TATLAN.bat.
Android: run RUN_TATLAN.bat on host and expose through a trusted HTTPS server. Open the HTTPS URL in Chrome > menu > Install app / Add to Home screen. This is a PWA, not an APK. Temporary tunnel interstitials may prevent installation or microphone use. Host must remain online.
Original database excluded to avoid distributing personal records. For local migration only, stop both servers and copy your original backend/tatlan.db into the new backend folder before starting.
No offline AI on Android. No production security audit.
