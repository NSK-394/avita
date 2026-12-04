# Frontend review: `avita-frontend (4).tar.gz` (4 Dec)

For P2. Checked against `Avita Frontend Brief.pdf` and `docs/api.md`. Code read only, not run.

## Re-review of the pushed frontend (`42727e6`, 4 Dec 12:18)

All 9 steps below are done. Checked by P1/Claude against the backend in **mock mode** (no Sethu calls):

| Check | Result |
|---|---|
| `api.ts` paths and bodies vs `docs/api.md` | All 14 match |
| Response shapes (backend driven in-process) vs the TypeScript interfaces | Match, including the 409 error envelope |
| `tsc`, `vitest` (5), `npm run build` (contrast + SVG checks) | Pass |
| Playwright, 9 tests, against our real backend | **9/9 pass** once fix 1 is made |
| Scan for `dangerouslySetInnerHTML`, `eval`, password, officer name, `localStorage` | None |

Fixes, in order:

1. `tests/console.spec.ts` saves screenshots to `C:\Users\DELL\.gemini\antigravity\brain\…`, a folder on your laptop: tests 2 and 3 crash anywhere else and the serial suite skips the rest. Use `test-results/`.
2. In live mode the top strip says "LIVE Sethu mode — real verifiable credential network" and loses SIMULATED. The police unit is simulated in both modes: "SIMULATED police unit, synthetic data · Live Sethu".
3. **Issue** is enabled for an active worker. Each press issues another credential, and the backend then suspends / reinstates / revokes **every** live credential of that worker (by design: a school may hold an older copy). Three presses = three Sethu writes per later status change, about 5 s each in live mode. Disable Issue when `status === 'active'`, or label it "Re-issue" and confirm.
4. **Clear** in the Sethu call strip runs a full `/reset` with no confirmation; the header's Reset asks first. Route Clear through the same confirm bar.
5. The QR holds only the first 400 characters of the presentation, so it cannot be scanned into anything that verifies. Label it illustrative.
6. `frontend/README.md` says to copy `frontend/.env.example`, which is not committed (works without it: the default is `http://localhost:8000`). Commit it or drop the step.

**Follow-up (`9310b05`, 12:54):** all six fixed, and 9/9 Playwright pass against `scripts/run.sh`. Two small things left:

- The Sethu strip's Clear asks "Clear the visible Sethu call log?" but runs the full `/reset` (school records and cases too). Say "Reset the demo?" or drop Clear and keep only the header's Reset.
- The top strip no longer shows the mode, so on screen mock and live look the same. Add "· Mock Sethu" / "· Live Sethu" after "SIMULATED police unit, synthetic data" (from `GET /health` → `sethu_mode`).

## What to do next (4 Dec afternoon), in this order (done in `42727e6`)

The backend is ready, and since 4 Dec it has been checked against real Sethu (all live probes pass, including selective disclosure). Code freeze is **Sat 10:30**. Aim to have steps 1-5 working against the mock backend **by tonight**, so P1 can rehearse in live mode on Saturday morning.

1. **Run the backend locally in mock mode** (no key, no network): see `README.md` "Running (dev)". It serves on `http://localhost:8000`. In `api.ts`, set the axios `baseURL` to that and drop the `/api` prefix everywhere (wiring map below).
2. **Police screen:** `GET /workers`, `POST /credentials/issue`, `GET /cases` with an **Approve** button per case, and `POST /status/{worker_ref}/{action}`. Show refusals as messages, not as crashes: `409 FLAG_ONLY` (approving the FIR `C-101`), `409 CONFLICT` (reinstate after revoke: enable that button), `409 CONVICTED`, `409 SUSPENDED`.
3. **Worker wallet:** the share checkboxes are exactly `role_scope`, `age_18_plus` and `photo_sha256`, then **Present to school** (`POST /presentations`). This is the judging highlight, and it now works on real Sethu: unticked claims are never sent.
4. **School screen:** `POST /challenges`, then `POST /verify` (see "Verify flow" below). Show only a big **Cleared** / **Not currently cleared**, plus what was disclosed. Add a **Run nightly check now** button (`POST /nightly-check`). The school list reads `GET /disclosed`, never `/workers`.
5. **Attack panel:** 5 buttons, `POST /attacks/{name}`. Show `rejected_by` (Sethu or Avita) and `reasons`. The edited-claim attack now lists **three** reasons: `sethu:signature`, `sethu:schema_match`, `sethu:holder_binding` (`docs/api.md`, updated 4 Dec).
6. **Sethu call strip:** `GET /calls`, with a **Clear** button (`POST /reset`).
7. **Live-mode behaviour:** each Sethu write takes **5 s or more** in live mode, so show a spinner and disable the button while waiting. On `504 SETHU_TIMEOUT`, reload `/workers` before letting anyone press again, because the action may have gone through. Show `429` and `503` as "Sethu is busy / unreachable, try again". **Never retry automatically.**
8. **Login:** keep the page as a **role picker** only. Remove the "Continue with digital identity" button, the browser password and the "approving officer name" field. If P1 adds a backend token later, it is one header in `api.ts`.
9. **Put the code in the repo:** commit it under `frontend/` (empty now) and push it, so P1 can run frontend and backend together for the rehearsal. No `node_modules`, no `.env`.

## Verdict

The look is good: login page, SIMULATED banner, police console, wallet card, loading/error states. But **every backend call points to an API that does not exist** (`/api/...`), and the screens that win the demo are missing: worker presents, choose what to share, nightly check, attack panel, case Approve. Wire to `docs/api.md` first; polish later.

## Against the brief

| Brief item | Status | Note |
|---|---|---|
| Role switcher, **no real login** | Different | A user ID + password login was built. See "Your two questions" |
| SIMULATED banner | Done | |
| Sethu call strip | Partly | Calls `/api/activity`; ours is `GET /calls`. No **Clear** button (`POST /reset`) |
| Error and loading | Done | |
| Police: worker list | Partly | 12 made-up workers in `api.ts`; the backend has `W-01`..`W-03`. Show what `GET /workers` returns |
| Police: issue | Partly | Wrong path and body. Drop the expiry picker: the backend sets 12 months |
| Police: **case feed + Approve** | Missing | "Case Review" is a static rules table. Needs `GET /cases` + an Approve button per case |
| Police: FIR = "Flagged for review" | Partly | Only a note in the suspend dialog. The FIR is case `C-101` (`state: flag_only`) |
| Police: suspend / reinstate / revoke | Done (UI) | Wrong path. "Reinstate after revoke shows the refusal": the button is disabled, so the refusal never shows. Enable it on revoked and show the 409 |
| Wallet: pick worker, card, status | Done (UI) | Issuer DID is fake (`did:sethu:avita-police-sim`): use `credential.issuer_did` |
| Wallet: **choose what to share** | Wrong claims | Checkboxes are role / institution / clearance / expiry. Ours: `role_scope`, `age_18_plus`, `photo_sha256`. "Institution" is not in the credential; clearance and expiry are always shown |
| Wallet: **Present to school** | Missing | Needs `POST /presentations` |
| School: big green / red | Partly | The result shows ~10 extra fields and can say **REVOKED** / **EXPIRED**. The school must see only **Cleared** / **Not currently cleared** |
| School: **Run nightly check now** | Missing | `POST /nightly-check` |
| School: never shows reasons | Broken | The school's "Employee Registry" reads `/workers` (police data: names and status). Use `GET /disclosed` |
| **Attack demo panel** | Missing | 5 buttons, `POST /attacks/{name}` |
| Optional: reset button | Missing | `POST /reset` |

## Wiring map: your call → our endpoint

Base URL `http://localhost:8000` (no `/api` prefix). All bodies use `snake_case`.

| You call now | Call this instead | Notes |
|---|---|---|
| `GET /api/workers` | `GET /workers` | `worker_ref`, `display_name`, `role_scope`, `credential` (`null` before issue; `status`: `active` / `suspended` / `revoked` / `expired`), `last_school_check` |
| `POST /api/credentials/issue` | `POST /credentials/issue` | Body `{"worker_ref": "W-01"}` (`schema_version` defaults to `v2`) |
| `POST /api/credentials/{cred}/{action}` | `POST /status/{worker_ref}/{action}` | By **worker**, not credential. No body |
| (static table) | `GET /cases`, `POST /cases/{case_id}/approve` | Approve on `C-102` suspends W-01; `C-103` reinstates; `C-104` revokes W-03. Approve on `C-101` (FIR) answers `409 FLAG_ONLY`: show it |
| (local preview only) | `POST /presentations` | `{"worker_ref", "audience", "disclose": [...], "nonce"}` |
| `POST /api/verify/{cred}` | `POST /challenges`, then `POST /verify` | See "Verify flow" below |
| (none) | `POST /nightly-check` | |
| school list from `/api/workers` | `GET /disclosed` | Only what the school learned |
| `GET /api/activity` | `GET /calls` | `at`, `op`, `http_status`, `ok`, `error_code`, `summary`, `duration_ms` |
| (none) | `POST /attacks/{name}` | `edited-claim`, `replay`, `impostor`, `unapproved-issuer`, `forged`. Show `reasons` and `rejected_by` (Sethu vs Avita) |
| (none) | `POST /reset` | Clear button |
| `GET /api/issuers` (online check) | `GET /health` | |
| `POST /api/auth/login` | (none) | See below |

## Verify flow (the core of the demo)

The school does **not** look a credential up by ID. That would be a status lookup, like DigiLocker. The worker **presents**, and shares only what they tick:

1. School: `POST /challenges` `{"audience": "school:greenfield-public-school"}` → `nonce`.
2. Worker: tick claims, then `POST /presentations` with `worker_ref`, the same `audience`, `disclose`, `nonce` → `presentation` (a long string).
3. School: `POST /verify` with `presentation`, `audience`, `nonce`, `worker_ref` → `result`: `cleared` / `not_cleared`, plus `disclosed`.

In the app, keep `presentation` in shared React state between the Worker and School screens (it stands in for a QR scan). Each nonce works once. The school **requires** `photo_sha256`: if the worker unticks it, the result is "Not currently cleared". `age_18_plus` is the derived answer ("over 18" without a birth date), which is a judging highlight: show it.

## Your two questions

**"Keep password + DID login?"**
- **No DID login.** On Sethu the platform holds every private key, so a worker cannot prove from a browser that they control their DID. A "Continue with digital identity" button would promise something the system cannot do, and judges at a decentralised-trust workshop will ask "who holds the key?". Remove the button.
- **Password:** the current check is in the browser (`avita-demo` is in the JS bundle), so it protects nothing. Keep the login page as a **role picker** (it looks good). Only keep a password field if P1 adds role passcodes in the backend (being decided now).

**"Should we implement RBAC?"**
- Not in the browser: a role in `sessionStorage` stops nobody, because anyone can call the API directly. If we do RBAC, **the backend enforces it** (for example, the school role cannot call `/workers`). The frontend's only job would be to send one header.
- So for now: put the token header in one place (the axios instance in `api.ts`) so it is a one-line change later. P1 will confirm today.

## Smaller things

- Remove the "Authorised approving officer: name" field: it collects personal data the backend never uses.
- Status colours: police screen may show suspended / revoked; school screen only cleared / not cleared.
- Start the backend with `--port 8000` (`docs/api.md`, "Run it"). CORS already allows `localhost:5173`.
