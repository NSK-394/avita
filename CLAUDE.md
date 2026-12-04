# SETU Hackathon: project context

Team of 5 B.Tech students. Winter School on Decentralised Trust, IIT Madras.
**Deadline: Sat 5 Dec 2026, 1:00 PM. Code freeze 10:30 AM.** Goal: one standout, 5-minute-demoable project.

**Project: Avita.** A simulated police unit (issuer) issues "cleared for child-facing work" credentials to school staff and van drivers (holders); a school (verifier) re-checks nightly. FIR = flag only; chargesheet/cognizance + reviewer approval = suspend; discharge/acquittal = reinstate; conviction = revoke. See `README.md`.

## Sethu access rule (3 Dec)
**Claude never calls Sethu or its APIs, not even GET.** Claude writes the exact commands and code; P1 runs them and pastes back only non-secret output. The app's live mode is run by P1 only. Automated tests use the mock client and never touch the network.

## Platform (fixed)
SETU = Semantic Electronic Trust Utility: a federated blockchain trust registry built on the issuer → holder → verifier triangle.
- On chain: DIDs, schema hashes, credential status, hashes/anchors. **Never personal data.**
- Off chain: app DB (PII, consent receipts, logs) and encrypted IPFS (large, write-once blobs).
- We get a Swagger JSON, a team auth token, ≤10 approved schemas, and need 3 DIDs (issuer, holder, verifier).

## Judging cues (from facilitators)
1. Narrow problem where the triangle appears naturally.
2. Show today vs. with SETU, and why SETU is better.
3. **Selective disclosure is the highlight**, incl. derived answers ("age > 18", "CGPA > 8"). Plain store/issue/verify = "run of the mill". DigiLocker = full disclosure.
4. No personal data on chain.
5. The app validates issuers. The chain is a dumb ledger.
6. Handle change: revocation, expiry, schema v2, name change.
7. MVP = full triangle working end to end.
8. Academic credentials are too simple.

Already demoed by organizers (avoid unless clearly beyond): academic credentials; AI-agent identity in bank lending (fake/suspended agent rejected, over-limit mandate rejected, human approval above threshold); agent stable matching with commit-reveal.

## What SETU supports: VERIFIED vs ASSUMED
Sources: the facilitator transcript (`~/Downloads/setu_transcript_accurate.txt`, refs `Lnn`) and, since 3 Dec, the Sethu `openapi.yaml`. **Where they disagree, the spec wins.**

| Capability | Status | Source |
|---|---|---|
| Team auth token on every call | Stated | L290 |
| Create DID (POST) / resolve DID (GET) | Stated | L290-291 |
| Register schema (POST), needs organizer approval, ≤10 | Stated | L291-292, L348 |
| Issue credential | Stated | L292 |
| Holder "create presentation proof" API | Stated | L346 |
| Verifier-initiated "request proof" API | **Does NOT exist** (corrected 3 Dec from `openapi.yaml` v0.1.0; the L346 remark was wrong). Verifier makes its own nonce + audience, holder calls `POST /v1/presentations`, verifier calls public `POST /v1/verify` | openapi.yaml |
| Credential status / revocation on chain | Stated as design | L247, L252 |
| Verifier resolves issuer public keys via SETU | Stated (participant summary) | L339 |
| Generic hash/anchor endpoint | **Corrected 3 Dec:** no generic anchor; the asset API (`POST /v1/assets`, `metadata_hash`/`media_hash` = `0x`+SHA-256, transfer with `expected_owner_did`, history, proof-bundle) is the closest | openapi.yaml |
| Suspend (vs. revoke), expiry field | **Corrected:** revoke (permanent), suspend/reinstate (reversible), `valid_until` → `validUntil` (always visible to verifier) | openapi.yaml |
| Field-level selective disclosure | **Corrected: NATIVE.** SD-JWT, `disclosable` = top-level claims only; holder picks `disclose` in `POST /v1/presentations` | openapi.yaml |
| Predicates / derived answers (">18") | Not native: issuer pre-signs boolean claims | openapi.yaml (absence) |
| Who may write status | **Corrected:** issuing team only (revoke/suspend/reinstate) | openapi.yaml |
| Keys / tenancy | Platform holds every private key; a presentation must come from the team holding the subject DID; issuing to another team's DID stores it for that team too; `POST /v1/credentials/import` exists | openapi.yaml |
| Schema / issuer approval | Operator approval needed for both; lifetime quotas on dids, issuer_dids, schemas, credentials (values via `GET /v1/account`) | openapi.yaml |
| `GET /v1/account` (quotas) | **Session token only** (`ss_sethu_`, from `POST /v1/session`); an API key answers 403 `SESSION_REQUIRED`. **Live 3 Dec: `POST /v1/session` answers 404 on the API host.** Read quotas from the console Usage panel (`docs/quotas.md`) | openapi.yaml L423, L2762; docs/sethu-tests.md |
| Write rate limit | **Live 3 Dec:** the 5th write in a quick burst answered 429 `RATE_LIMITED` "too many writes; retry in 3 s", nothing written. The client must space writes and honour `Retry-After`, never loop | docs/sethu-tests.md |
| DID create idempotency | DID `label` is unique per team: a repeat create answers 409 `CONFLICT` naming the existing DID, so a retry spends no slot. `issuer_dids` counts role `issuer` **or** any DID that called `POST /v1/issuers` | openapi.yaml L630-636, L944 |
| Unapproved issuer | Refused **at issuance**: 403 `ISSUER_NOT_APPROVED` | openapi.yaml L1001 |
| `issuer_approved` check | Chain approval per (DID, schema); any team may request any active schema. Not proof of "police": the app allow-list is the real check | openapi.yaml L944 |
| Reinstate after revoke | 409 `CONFLICT` (chain never clears a revocation bit) | openapi.yaml L1207 |
| `valid_until` | Must be later than now at issuance (no back-dated expiry) | openapi.yaml L1013 |
| Holder binding | Checked only for a presentation or when the verifier passes `nonce`/`audience`; a bare SD-JWT without KB verifies. KB freshness: **not enforced** (live T11, 4 Dec: a 2.9 h old presentation still passes `holder_binding` with its own nonce/audience), so replay protection is Avita's single-use nonce. Overnight age unverified | openapi.yaml L589, L3500; docs/sethu-tests.md |
| Verifier identity | `POST /v1/verify` is public; `audience` is any string ≤512. Verifier needs no DID | openapi.yaml L3477 |
| Schema revoked by operator | Stops new issuance only; issued credentials stay valid. v1 cutoff must be an app rule | openapi.yaml L3220 |
| Presentation holder | `holder_did` must be in our wallet **and** be the subject. Platform holds all keys, so it cannot tell our holders apart: impostor check is app-level | openapi.yaml L1256 |

**Live probes 4 Dec (`docs/sethu-tests.md`), all PASS:** issue/present/verify; suspend → only `suspension_status` fails on the same presentation; reinstate; revoke → `revocation_status` fails, reinstate 409; replay at another audience or nonce → `holder_binding`; edited claim / forged signature invalid; status list public; non-subject presentation 404; back-dated `valid_until` 400; re-issue to a holder after revoke works; expiry → `validity_period`; rogue issuer was **approved** by the organiser, so Sethu says valid and only our allow-list rejects it. Selective disclosure with claims withheld passes `schema_match` (T12); an edited disclosure fails `signature`, `schema_match` and `holder_binding`. Police approved for v1 and v2. T11 (12:47): a presentation 2.9 h old re-verifies with `holder_binding` passing, so the nightly re-check works live and freshness is app-level. Still open: the same re-check after about 23 h (Sat morning).

Spec: https://api.13-126-76-180.sslip.io/openapi.yaml (v0.1.0). Claude reads the spec file only; see "Sethu access rule" above.

## Architecture rules (enforced by hooks)
- All SETU calls live in `app/chain/` (or any file with `setu_client` / `SETU_BASE_URL` / `SETHU_BASE_URL`). Nothing in there may touch PII field names: `name, dob, aadhaar, phone, email, address, roll_number` (+ synonyms). The PreToolUse hook blocks it. To override one line, add a `pii-ok: <reason>` comment (needed for the schema `name` field in `POST /v1/schemas`).
- Workers are identified to Sethu only by an opaque `worker_ref`.
- `data/` is owned by P4, `frontend/` by P2: never edit them.
- Selective disclosure = Sethu's native SD-JWT (top-level claims) + issuer-pre-signed boolean claims for derived answers. (Corrected 3 Dec: earlier text said we must build SD ourselves.)
- Every attack test lives in `tests/attacks/` and asserts **rejection**.

## Conventions
- Say what's verified vs. assumed. No fact about SETU, law or standards without a source or "unverified".
- Blunt, short, tables.
- When a decision is made, write a line starting `DECISION:` in the reply. The Stop hook copies these into `DECISIONS.md`.
- Commits and PRs go out under P1's name only: **no `Co-Authored-By` trailer and no AI attribution** in commit messages or PR descriptions.

## Files
| File | Purpose |
|---|---|
| README.md | What Avita is, layout, ownership, how to run |
| DECISIONS.md | Decision log (auto-appended; stays at root, the Stop hook writes here) |
| TOOLING.md | Hooks, agents, skill candidates |
| docs/api.md | API contract with P2 (frontend) |
| docs/quotas.md | Sethu quotas as pasted by P1 |
| docs/sethu-tests.md | One line per live probe result |
| docs/research/RESEARCH.md | Problems + sources |
| docs/research/IDEAS.md, IDEAS2.md | 30+ ideas, kill filter |
| docs/research/SCORES.md | Scored survivors + red-team |
| docs/research/TOP3.md | Final top 3 + recommendation |
| docs/research/VALIDATION*.md | Validation passes per idea (SafeStaff = Avita) |
