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

## 2026-12-03 19:37
- Quotas are read by a hand-run script (`scripts/sethu_quotas.py`), not curl, so the password is never typed on a command line and the session token is never shown.
- Hand-run Sethu operator scripts live in `scripts/`, not `app/chain/`. They mention `SETHU_BASE_URL`, so the PII lint still checks them.

## 2026-12-03 19:41
- `scripts/sethu_quotas.py` always verifies TLS with certifi's CA bundle and ignores `SSL_CERT_FILE`/`SSL_CERT_DIR`; `certifi==2026.11.20` is pinned in `requirements.txt`.

## 2026-12-03 (Phase 3)
- Quotas are read by P1 from the Sethu console Usage panel; the quota script is removed because POST /v1/session answers 404 on the API host. Supersedes the 19:37 entries about scripts/sethu_quotas.py.
- The certifi pin stays: the Phase 4 Sethu client must build its TLS context from certifi so a broken SSL_CERT_FILE (conda) cannot crash live mode.
- DID budget (proposed): avita-police, avita-rogue-issuer, avita-worker-01..03; school verifier has no DID; warm-up DIDs are left untouched; credentials capped at 60.

## 2026-12-03 19:56
- DID budget approved; the rogue issuer DID is created without a role so no issuer slot is spent until it requests issuer status.
- Manual Sethu setup runs in Git Bash with curl; the API key is read with `read -rsp` (not typed on the command line) and `SSL_CERT_FILE` is unset for that shell.

## 2026-12-03 20:00
- Schema v1 = `cleared_child_facing` (always shown) + disclosable `role_scope`, `age_18_plus`, `photo_sha256`; v2 = v1 + always-shown `national_registry_checked`. No name, DOB or address in either.
- Public Sethu IDs (DIDs, schema IDs, approval status) are tracked in `docs/sethu-ids.md`.

## 2026-12-03 20:44
- The mock Sethu uses standard SD-JWT token shapes with stand-in signatures; the live behaviour of each check gets confirmed in Phase 6.
- A police suspend, reinstate or revoke applies to every live credential the worker holds, not only the current one.
- No new clearance for a worker who holds a revoked credential (409 CONVICTED), and `/reset` cannot lift it; to rehearse in mock mode, restart the server.
- A POST whose Origin header is not in AVITA_CORS_ORIGINS gets 403 ORIGIN_NOT_ALLOWED; this is the only caller check until the operator-token decision.
- One SQLite file per SETHU_MODE (`avita-mock.db`, `avita-live.db`); a database refuses to run in the other mode.

## 2026-12-03 20:48
- Issuing is refused with 409 SUSPENDED while the worker holds a suspended credential; reinstate first.

## 2026-12-04 09:46
- The live client spaces Sethu writes 5 s apart. It retries only once, and only after a 429 with Retry-After of 30 s or less. A timeout or lost connection is never retried.
- Live probes run against a spare holder DID (`avita-probe-01`), never a demo worker's. At most 3 credentials per run.
- The live app and the probe script must not run at the same time, because write spacing is per process.

## 2026-12-04 13:06
- The synthetic seed upserts the demo workers on every start; it is their source of truth.
- `scripts/run.sh` is the way to run the demo: mock by default, live only as `live NAME` with a fresh `avita-live-NAME.db` per rehearsal and a separate one for the demo.

## 2026-12-04 14:08
- The demo runs on live Sethu (`scripts/run.sh live demo`, fresh database); mock is only for development, tests and an announced fallback.

## 2026-12-04 19:44
- No caller authentication for the consent-request flow. It is a local demo build: worker and school identity are asserted in the request body, and `X-Avita-Role: police` is a demo-level label, not security. This will be listed as an open risk, not fixed.

## 2026-12-04 19:44
- The fake login lists the demo accounts with their demo credentials pre-filled on screen; one click on an account plus "Log in" enters that role's screen. No real auth, no stored passwords, no tokens.
