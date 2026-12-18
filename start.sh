#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
HOST="http://127.0.0.1"
PORT=8000
URL="$HOST:$PORT"

if curl --silent --fail --max-time 2 "$URL/api/health" | grep -Eq '"status"[[:space:]]*:[[:space:]]*"ok"'; then
  open "$URL"
  exit 0
fi

PYTHON_BIN=""
if command -v python3.12 >/dev/null 2>&1; then
  PYTHON_BIN="python3.12"
elif command -v python3.11 >/dev/null 2>&1; then
  PYTHON_BIN="python3.11"
elif command -v python3.14 >/dev/null 2>&1; then
  PYTHON_BIN="python3.14"
elif command -v python3 >/dev/null 2>&1 && python3 -c 'import sys; raise SystemExit(sys.version_info[:2] not in {(3, 11), (3, 12), (3, 14)})'; then
  PYTHON_BIN="python3"
else
  echo "Install Python 3.11, 3.12, or 3.14, then run this script again."
  exit 1
fi

PORT="$("$PYTHON_BIN" -c '
import socket
for port in range(8000, 8100):
    with socket.socket() as server:
        try:
            server.bind(("127.0.0.1", port))
        except OSError:
            continue
        print(port)
        break
else:
    raise SystemExit("No free local port found between 8000 and 8099.")
')"
URL="$HOST:$PORT"

if [ ! -x .venv/bin/python ]; then
  "$PYTHON_BIN" -m venv .venv
fi

.venv/bin/python -m pip install -r backend/requirements.txt

.venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port "$PORT" &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

attempt=0
until curl --silent --fail "$URL/api/health" >/dev/null; do
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    wait "$SERVER_PID"
    exit 1
  fi
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 30 ]; then
    echo "TatLan did not become ready at $URL."
    exit 1
  fi
  sleep 1
done

open "$URL"
wait "$SERVER_PID"
