#!/usr/bin/env bash
# Start the Avita backend (port 8000) and frontend (port 5173) together. Ctrl+C stops both.
#
#   scripts/run.sh               mock Sethu: no key, no network, a fresh state every start
#   scripts/run.sh live NAME     live Sethu, database avita-live-NAME.db (with P1's OK).
#                                The key comes from .env (saved by scripts/setup.sh), or set it
#                                in the SAME shell first, on its own line:
#                                read -rsp "Sethu API key: " SETHU_API_KEY; echo; export SETHU_API_KEY
#
# Live mode spends real Sethu quota (credentials are lifetime, revoke is permanent).
# Never run the frontend's `npm run test:e2e` while a live backend is up: it issues credentials.
set -euo pipefail
cd "$(dirname "$0")/.."

MODE="${1:-mock}"
case "$MODE" in
  mock)
    export SETHU_MODE=mock
    unset SETHU_API_KEY
    export AVITA_DB_PATH="avita-mock.db"
    ;;
  live)
    NAME="${2:-}"
    if [[ ! "$NAME" =~ ^[A-Za-z0-9_-]+$ ]]; then
      echo "live mode needs a database name (letters, digits, - or _), e.g.: scripts/run.sh live rehearsal1"
      exit 2
    fi
    # The key comes from this shell, or from this laptop's git-ignored .env (written by scripts/setup.sh;
    # the backend reads .env itself). It is never printed.
    if [ -z "${SETHU_API_KEY:-}" ] && ! { [ -f .env ] && grep -qE '^SETHU_API_KEY=[^[:space:]]+' .env; }; then
      echo "No Sethu API key: run scripts/setup.sh and paste it (saved only in .env), or paste the read -rsp line first."
      exit 2
    fi
    export SETHU_MODE=live
    export AVITA_DB_PATH="avita-live-$NAME.db"
    if [ -f "$AVITA_DB_PATH" ]; then
      echo "Note: $AVITA_DB_PATH exists, so this run continues its state. Use a new NAME for a clean start."
    fi
    ;;
  *)
    echo "usage: scripts/run.sh [mock | live NAME]"
    exit 2
    ;;
esac

PY=".venv/Scripts/python"
[ -x "$PY" ] || PY=".venv/bin/python"
[ -x "$PY" ] || { echo "No .venv found: see README 'Running (dev)'."; exit 2; }

# Refuse to start next to another server: the page would talk to whichever backend owns port 8000.
for port in 8000 5173; do
  if curl -s --max-time 1 -o /dev/null "http://localhost:$port/"; then
    echo "Port $port is already in use. Stop that server first (Ctrl+C in its terminal)."
    exit 2
  fi
done

if [ ! -d frontend/node_modules ]; then
  echo "Installing frontend packages (first run only)..."
  (cd frontend && npm ci --no-audit --no-fund)
fi

"$PY" -m uvicorn app.main:create_app --factory --host 127.0.0.1 --port 8000 --log-level warning &
BACKEND_PID=$!
stop_backend() {
  # Git Bash: plain kill can miss a native Windows process, so stop it by its Windows PID too.
  if [ -r "/proc/$BACKEND_PID/winpid" ] && command -v taskkill >/dev/null; then
    taskkill //F //T //PID "$(cat "/proc/$BACKEND_PID/winpid")" >/dev/null 2>&1 || true
  fi
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap stop_backend EXIT INT TERM

HEALTH=""
for _ in $(seq 1 40); do
  HEALTH="$(curl -s --max-time 1 http://localhost:8000/health || true)"
  [ -n "$HEALTH" ] && break
  sleep 0.5
done
if [ -z "$HEALTH" ]; then
  echo "Backend did not start (see the error above)."
  exit 1
fi
case "$HEALTH" in
  *"\"sethu_mode\":\"$MODE\""*) ;;
  *) echo "Backend answered in the wrong mode: $HEALTH"; exit 1 ;;
esac

echo
echo "  Backend : http://localhost:8000   $HEALTH"
echo "  Database: $AVITA_DB_PATH"
echo "  Open    : http://localhost:5173   (use localhost, not 127.0.0.1)"
echo "  Ctrl+C stops both."
echo

cd frontend
npm run dev -- --host localhost --port 5173 --strictPort
