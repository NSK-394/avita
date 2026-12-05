#!/usr/bin/env bash
# One-time setup on a new laptop (Git Bash on Windows, or macOS/Linux). Run from anywhere:
#
#   scripts/setup.sh
#
# 1. Creates .venv and installs the Python packages (needs Python 3.11+, we use 3.12).
# 2. Installs the frontend packages (needs Node.js 18+).
# 3. Creates .env from .env.example (git-ignored: it never goes to GitHub).
# 4. Optionally asks for the Sethu API key (hidden input) and keeps it ONLY in this laptop's .env,
#    so `scripts/run.sh live NAME` works without pasting it each time. Press Enter to skip (mock only).
#
# Safe to run again: it skips what is already done, and can replace the stored key.
set -euo pipefail
cd "$(dirname "$0")/.."

say() { printf '\n== %s\n' "$*"; }

# --- Python -------------------------------------------------------------------------------
PY=""
for cand in "py -3.12" "py -3" python3.12 python3 python; do
  if $cand -c 'import sys; sys.exit(0 if sys.version_info >= (3, 11) else 1)' >/dev/null 2>&1; then
    PY="$cand"
    break
  fi
done
[ -n "$PY" ] || { echo "Python 3.11+ not found. Install Python 3.12 from python.org, reopen Git Bash, run again."; exit 2; }

VPY=".venv/Scripts/python"
[ -x "$VPY" ] || VPY=".venv/bin/python"
if [ ! -x "$VPY" ]; then
  say "Creating .venv with: $PY"
  $PY -m venv .venv
  VPY=".venv/Scripts/python"
  [ -x "$VPY" ] || VPY=".venv/bin/python"
fi
say "Installing Python packages"
"$VPY" -m pip install --disable-pip-version-check -q -r requirements.txt

# --- Node / frontend ----------------------------------------------------------------------
command -v node >/dev/null || { echo "Node.js not found. Install Node.js 20 LTS from nodejs.org, reopen Git Bash, run again."; exit 2; }
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 18 ] || { echo "Node.js $NODE_MAJOR is too old: install Node.js 20 LTS."; exit 2; }
if [ ! -d frontend/node_modules ]; then
  say "Installing frontend packages (about 1 min)"
  (cd frontend && npm ci --no-audit --no-fund)
else
  say "Frontend packages already installed"
fi

# --- .env (git-ignored) ---------------------------------------------------------------------
if [ ! -f .env ]; then
  cp .env.example .env
  say "Created .env from .env.example (mock by default)"
fi
git check-ignore -q .env 2>/dev/null || { echo "Refusing to continue: .env is not git-ignored here."; exit 2; }

HAS_KEY=no
grep -qE '^SETHU_API_KEY=[^[:space:]]+' .env && HAS_KEY=yes
say "Sethu API key for LIVE mode"
if [ "$HAS_KEY" = yes ]; then
  echo "A key is already stored in this laptop's .env. Paste a new one to replace it, or press Enter to keep it."
else
  echo "Paste the team key to enable live mode on this laptop, or press Enter to skip (mock only)."
fi
echo "Input is hidden. The key is saved only in .env on this laptop, never in GitHub."
KEY=""
IFS= read -rsp "Sethu API key: " KEY || true
echo
KEY="${KEY//$'\r'/}"
KEY="${KEY#"${KEY%%[![:space:]]*}"}"
KEY="${KEY%"${KEY##*[![:space:]]}"}"
if [ -n "$KEY" ]; then
  case "$KEY" in
    *[[:space:]]*) echo "That key contains spaces: not saved."; exit 2 ;;
  esac
  tmp="$(mktemp .env.XXXXXX)"
  grep -v '^SETHU_API_KEY=' .env > "$tmp" || true
  printf 'SETHU_API_KEY=%s\n' "$KEY" >> "$tmp"
  mv "$tmp" .env
  chmod 600 .env 2>/dev/null || true
  unset KEY
  HAS_KEY=yes
  echo "Key saved in .env (git-ignored)."
fi

say "Done"
echo "  Mock (no key, no network):  scripts/run.sh"
if [ "$HAS_KEY" = yes ]; then
  echo "  Live (real Sethu, P1's OK): scripts/run.sh live NAME     e.g. scripts/run.sh live demo"
  echo "  Only ONE laptop may run live at a time. Never run npm run test:e2e while live is up."
else
  echo "  Live: run scripts/setup.sh again and paste the key, then scripts/run.sh live NAME"
fi
echo "  Then open http://localhost:5173 (localhost, not 127.0.0.1)."
