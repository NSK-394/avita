# Avita: continuous child-safety clearance on Sethu

Team Avita, Sethu Hackathon (Winter School on Decentralised Trust, IIT Madras), 5 Dec 2026.

> All police and case data in this project is **SIMULATED**. No real FIRs, names or photos.

## What it does

A simulated police unit (**issuer**) issues a "cleared for child-facing work" credential to school staff and van drivers (**holders**). The school (**verifier**) re-checks every worker each night. The credential's status follows the case:

| Case event | Effect on the credential |
|---|---|
| FIR registered | Flag for review only. Status does not change |
| Chargesheet / court cognizance + reviewer approval | Suspend |
| Discharge / acquittal | Reinstate |
| Conviction | Revoke (permanent) |

- Credentials are valid for 12 months.
- Schema v1 is rejected after a cutoff date; v2 is required.
- The school sees only **"Cleared"** / **"Not currently cleared"**, plus the claims the worker chose to disclose (SD-JWT selective disclosure).

Five attacks the demo shows being rejected: forged credential, edited claim, unapproved issuer, replay at a second school, impostor using a colleague's credential.

## Layout

| Path | What | Owner |
|---|---|---|
| `app/` | FastAPI app: config, db, routes, case rules, nightly job | P1 |
| `app/chain/` | The **only** code that talks to Sethu (client, mock client, call logger) | P1 |
| `tests/` | Unit tests | P1 |
| `tests/attacks/` | Attack tests; each asserts **rejection** | P1 |
| `docs/` | `api.md` (contract with P2), `quotas.md`, `sethu-tests.md` | P1 |
| `docs/research/` | Problem research and idea validation | Team |
| `data/` | `workers.json`, `cases.json`, `claims.md` (synthetic) | P4 |
| `frontend/` | Web UI | P2 |
| `DECISIONS.md` | Decision log | Team |

## Rules

- `SETHU_API_KEY` lives only in `.env` (git-ignored). Never commit, print or log it.
- No personal data goes to Sethu (no name, dob, aadhaar, phone, email, address, roll number). Workers are referenced by an opaque `worker_ref`.
- Live Sethu calls are run by P1 only. Quotas are lifetime and revoke is permanent.
- Edit only the folders you own.

## Running (dev)

Python 3.11+ (we use 3.12), FastAPI, SQLite. On macOS/Linux use `.venv/bin/` instead of `.venv/Scripts/`.

```bash
python -m venv .venv                                   # or: uv venv --python 3.12 .venv
.venv/Scripts/pip install -r requirements.txt
cp .env.example .env                                   # SETHU_MODE=mock: no key, no network
.venv/Scripts/python -m uvicorn app.main:create_app --factory --reload --port 8000
# http://127.0.0.1:8000/health    http://127.0.0.1:8000/docs
.venv/Scripts/python -m pytest
```

- Tests never read `.env`, and `tests/conftest.py` blocks every non-loopback connection and DNS lookup, so a test can never reach Sethu.
- Start Claude Code **from this folder** so the hooks in `.claude/` (PII lint, secret scan, auto-pytest) load.
## New laptop: clone and run

Needs Git (Git Bash on Windows), Python 3.12 and Node.js 20 LTS.

```bash
git clone https://github.com/NSK-394/avita.git && cd avita
scripts/setup.sh            # venv, Python + frontend packages, .env; asks once for the Sethu key (hidden)
scripts/run.sh              # mock: no key, no network
scripts/run.sh live demo    # live Sethu, fresh database avita-live-demo.db
```

- The key is **never in GitHub**: `setup.sh` saves it only in this laptop's `.env` (git-ignored). Get it from P1 privately; press Enter at the prompt to stay mock-only.
- Only **one laptop runs live at a time** (shared write rate limit and lifetime quota). Never run `npm run test:e2e` while live is up.
- Then open http://localhost:5173 and follow `docs/demo-run.md`.

## Run the whole app (backend + frontend)

```bash
scripts/run.sh                    # mock Sethu (default): no key, no network
scripts/run.sh live rehearsal1    # live Sethu, fresh database avita-live-rehearsal1.db (P1 only; key set first)
```

Starts the backend on port 8000 and the frontend on http://localhost:5173 in one terminal; Ctrl+C stops both. It refuses to start if either port is taken, and checks that the backend answers in the mode asked for. The start-to-end checklist, and what changes in live mode, are in `docs/demo-run.md`.
