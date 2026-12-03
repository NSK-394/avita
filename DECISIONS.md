# DECISIONS

## 2026-12-02 (setup)
- Project lives in `~/setu-hackathon/`; hooks are project-scoped so they never fire in other projects.
- Selective disclosure is built in our app (salted per-field hashes, SD-JWT RFC 9901 style + issuer-signed predicate claims), because the transcript (L39, L361) says it is app design, not SETU-native.
- All SETU calls are quarantined in one chain module; the PII lint enforces it.

## 2026-12-03 (Phase 1)
- Repo is C:\Users\NIKHIL\setu-hackathon (not avina); research docs moved to docs/research/.
- Claude never calls Sethu or its APIs, not even GET. Claude writes the commands; P1 runs them and pastes back only non-secret output.
- Selective disclosure uses Sethu native SD-JWT (top-level disclosable claims). Supersedes the 2026-12-02 decision to build SD in our app.
- DECISIONS.md stays at the repo root (the Stop hook writes there), not in docs/.
- .claude/ (hooks, agents, settings.json) is committed so every teammate using Claude Code gets the same PII and secret guards.

## 2026-12-03 (Phase 2)
- Dev venv is Python 3.12 (made with uv); requirements.txt pins fastapi 0.165.1, uvicorn 0.55.0, httpx 0.29.0, python-dotenv 1.2.4, pytest 9.2.0.
- The app runs as uvicorn app.main:create_app --factory; there is no module-level app, so importing app code never reads .env or touches the DB.
- tests/conftest.py blocks every non-loopback connection, DNS lookup and asyncio connect, so pytest (and the auto-pytest hook) can never reach Sethu.
- Default dev port is 8000.
