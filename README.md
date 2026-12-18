# TatLan

## Run locally on macOS

Install **Python 3.12** (Python 3.11 and 3.14 are also supported). From the
project folder, run:

```sh
./start.sh
```

The launcher creates the Python environment, installs dependencies, starts the
backend and opens the app. Login, signup and saved workspaces run locally.
Do not open `frontend/index.html` directly; account features require the server.
If port 8000 is occupied, the launcher selects another local port.

### Optional local AI features

Install [Ollama](https://ollama.com/download), start it, then download the model:

```sh
ollama pull qwen2.5:3b
```

The AI mentor and proposal tools use this model. Voice transcription uses
Faster-Whisper and downloads its speech model the first time it is used.

## Windows

Install Python 3.11 or 3.12 and Ollama. Extract the project, then double-click
`RUN_TATLAN.bat`. It installs Python dependencies, retrieves the AI model, starts
the server and opens http://127.0.0.1:8000.

## Notes

Register with an 11-digit Myanmar phone number starting with `09` and a password
of at least 8 characters. Phone ownership is not verified. SQLite stores
accounts, sessions, per-account workspaces and mentor chat in
`backend/tatlan.db`; back it up before replacing project files. Existing
browser-only data is not automatically migrated.

Signup region and township choices use MIMU administrative names from the
HDX COD-AB MMR dataset; attribution and license details are in
`frontend/licenses.txt`.

Community sample content and simulated funding remain; account workspaces are
private, not a shared social feed. No payment or OTP is implemented. This is a
local prototype and is not security-certified for public deployment.
