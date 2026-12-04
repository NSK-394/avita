# Run the whole app and check it end to end

For whoever runs the demo or a rehearsal. One terminal, Git Bash, from the repo root.

## Start

```bash
scripts/run.sh            # mock Sethu: no key, no network, fresh state every start
```

First run installs the frontend packages (about 1 min). Then open **http://localhost:5173** (use `localhost`, not `127.0.0.1`). The terminal prints the backend's mode; check it says `"sethu_mode":"mock"`. **Ctrl+C** stops both servers.

## Walkthrough (about 10 min, mock mode)

The Sethu calls panel on the right gains a row for every Sethu call; a refused one shows **Rejected**.

| # | Tab | Do | You should see |
|---|---|---|---|
| 1 | Police | Open the page | Strip "SIMULATED police unit, synthetic data". W-01, W-02, W-03 show **NOT ISSUED**; cases C-101 to C-104 |
| 2 | Police | **Issue** W-01, W-02, W-03 | Each turns **ACTIVE**; the button becomes **Re-issue** (asks to confirm) |
| 3 | Police | **Approve** C-101 (FIR) | Notice "an FIR only flags the worker for review; it never changes the clearance". W-01 stays ACTIVE |
| 4 | School | **Create challenge** | "Challenge active. Ask the worker to press Present to school." |
| 5 | Worker | Acting as W-01. Untick **Over 18**. **Present to Greenfield Public School** | "Will share: role_scope, photo_sha256", "Withheld: Over 18", then "Presentation ready for Greenfield Public School" |
| 6 | School | **Verify presentation** | Green **CLEARED**. "What was shared": cleared for child-facing work, national registry checked, Role `school_transport`, photo fingerprint. **No Over 18** (withheld) |
| 7 | Police | **Approve** C-102 (chargesheet) | W-01 **SUSPENDED** |
| 8 | School | **Run nightly check now** | Red **NOT CURRENTLY CLEARED**, "Do not assign child-facing duties. Contact your police unit." No reason, never the word "suspended" |
| 9 | Worker | Acting as W-01 | **SUSPENDED**, "Your clearance is currently suspended.", Present button disabled |
| 10 | Police, then School | **Approve** C-103 (acquittal), then **Run nightly check now** | W-01 **ACTIVE** again; school shows **CLEARED** |
| 11 | Police | **Approve** C-104 (conviction) | W-03 **REVOKED** |
| 12 | Police | **Reinstate** W-03, then **Issue** W-03 | "a revoked credential cannot be reinstated" (409 CONFLICT), then "W-03 has a revoked clearance; no new clearance can be issued" (409 CONVICTED) |
| 13 | School, Worker, School | **New challenge**; Worker W-02, untick **Photo**, Present; School **Verify presentation** | **NOT CURRENTLY CLEARED**: the school requires the photo |
| 14 | Attack demo | **Run all five** | "5 of 5 attacks stopped", blocked by: forged → Sethu (`signature`, `holder_binding`); edited claim → Sethu (`signature`, `schema_match`, `holder_binding`); unapproved issuer → Avita (`issuer_not_trusted`); replay → Sethu (`holder_binding`); impostor → Avita (`holder_mismatch`, `photo_mismatch`) |
| 15 | Header | **Reset demo** → Confirm | Calls and school records cleared, cases back to **Approve**. W-03 **stays REVOKED** (Sethu state is never undone) |

Steps 1 to 15 were checked against the backend on 4 Dec (`docs/sethu-tests.md` has the live probes). The frontend's own Playwright suite covers the same flow: `cd frontend && npx playwright test` (mock backend only, see below).

## Live rehearsal (P1 only)

Same walkthrough, against real Sethu. In a **new** Git Bash window:

1. Paste this line **on its own**, then type the key (nothing is shown):
   `read -rsp "Sethu API key: " SETHU_API_KEY; echo; export SETHU_API_KEY`
2. `scripts/run.sh live rehearsal1` (a new name gives a fresh database `avita-live-rehearsal1.db`; use `demo` for the real demo).
3. Check the terminal says `"sethu_mode":"live"`, then walk steps 1 to 15.

What differs in live mode:
- Each Sethu write waits **at least 5 s**: buttons show a spinner. Do not click twice; the app never retries on its own.
- A full walkthrough spends about **4 credentials** (3 issues + 1 from the unapproved-issuer attack). Every **Re-issue** or extra unapproved-issuer run spends one more. Quota: 500, lifetime.
- **Revoke is permanent on Sethu.** W-03's revoked credential stays revoked; a fresh database issues W-03 a new one (probe T9).
- On "Sethu timed out", wait and reload the Police tab before acting again: the action may have gone through.
- **Never run `npx playwright test` / `npm run test:e2e` while a live backend is up.** It resets the demo and issues credentials.
