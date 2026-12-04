# Run the whole app and check it end to end

For whoever runs the demo or a rehearsal. One terminal, Git Bash, from the repo root.

## Start

```bash
scripts/run.sh            # mock Sethu: no key, no network, fresh state every start
```

First run installs the frontend packages (about 1 min). Then open **http://localhost:5173** (use `localhost`, not `127.0.0.1`). The terminal prints the backend's mode; check it says `"sethu_mode":"mock"`. **Ctrl+C** stops both servers.

## Log in (first screen)

The app opens on a demo login. There is no real authentication: click an account and its username and the dummy password `demo` (shown as dots) fill in, then press **Log in**. Nothing secret is stored; only the role and ref sit in the browser tab's `sessionStorage`. Each role sees only its own screen (a worker who types `/police/dashboard` is sent back to the wallet). **Attack demo** is a header tab for every login. **Log out** is in the header.

| Account (click it) | Username / password | Screen |
|---|---|---|
| Police reviewer | `police.reviewer` / `demo` | Police: workers, cases, Issue, status buttons, Issue after PCC |
| Worker W-01, W-02, W-03 | `W-01` / `demo` (and `W-02`, `W-03`) | Worker: own clearance, request inbox with the consent panel |
| Greenfield Public School | `greenfield.school` / `demo` | School: staff requests, nightly check, stored disclosures |

To change person, press **Log out** and pick the next account. Every tab has its own login, so two tabs can be two people at once (school in one, worker in the other). Every check goes through a consent request on the backend, so the other tab shows the change within about 4 s, or press **Refresh** on the school screen; with a single tab, just switch person with Log out. Every screen keeps the "SIMULATED police unit, synthetic data" strip, **Reset demo** and the Sethu calls panel (the login screen has the strip only).

## Walkthrough (about 10 min, mock mode)

The Sethu calls panel on the right gains a row for every Sethu call; a refused one shows **Rejected**. The **Tab** column below is the login to use: Police = Police reviewer, Worker = the named worker, School = Greenfield Public School.

| # | Tab | Do | You should see |
|---|---|---|---|
| 1 | Police | Open the page | Strip "SIMULATED police unit, synthetic data". W-01, W-02, W-03 show **NOT ISSUED**; cases C-101 to C-104 |
| 2 | Police | **Issue** W-01, W-02, W-03 | Each turns **ACTIVE**; the button becomes **Re-issue** (asks to confirm) |
| 3 | Police | **Approve** C-101 (FIR) | Notice "an FIR only flags the worker for review; it never changes the clearance". W-01 stays ACTIVE |
| 4 | School | **Request verification** on W-01 | A **Pending** row "Role, Over 18, Photo"; the button becomes **Request open** (disabled) |
| 5 | Worker | Log in as W-01. Inbox "Requests from schools": **Review**, untick **Over 18**, then **Approve** | "Will share: Role, Photo", "Withheld: Over 18", then "Approved for Greenfield Public School. Shared: Role, Photo." The request leaves the inbox |
| 6 | School | **Refresh** (or wait about 4 s), then **Verify** on the Approved row | Green **Cleared**. "What was shared": cleared for child-facing work, national registry checked, Role Van driver, photo fingerprint, valid until. **No Over 18** (withheld) |
| 7 | Police | **Approve** C-102 (chargesheet) | W-01 **SUSPENDED** |
| 8 | School | **Run nightly check now** (top of the page) | W-01's row shows a red **Not currently cleared** and "Do not assign child-facing duties. Contact your police unit." No reason, never the word "suspended" |
| 9 | Worker | Log in as W-01 | **SUSPENDED**, "Your clearance is currently suspended.", the QR tile marked "Not valid right now" |
| 10 | Police, then School | **Approve** C-103 (acquittal), then **Run nightly check now** | W-01 **ACTIVE** again; W-01's row shows a green **Cleared** |
| 11 | Police | **Approve** C-104 (conviction) | W-03 **REVOKED** |
| 12 | Police | **Reinstate** W-03, then **Issue** W-03 | "a revoked credential cannot be reinstated" (409 CONFLICT), then "W-03 has a revoked clearance; no new clearance can be issued" (409 CONVICTED). W-03's row now has **Issue after PCC** (see C10 to C12) |
| 13 | School, Worker, School | **Request verification** on W-02; log in as W-02, **Review**, untick **Photo**, **Approve**; School **Verify** | Red **Not currently cleared**, "What was shared": "Nothing was kept." The school requires the photo |
| 14 | Attack demo | **Run all five** | "5 of 5 attacks stopped", blocked by: forged → Sethu (`signature`, `holder_binding`); edited claim → Sethu (`signature`, `schema_match`, `holder_binding`); unapproved issuer → Avita (`issuer_not_trusted`); replay → Sethu (`holder_binding`); impostor → Avita (`holder_mismatch`, `photo_mismatch`) |
| 15 | Header | **Reset demo** → Confirm | Calls and school records cleared, cases back to **Approve**. W-03 **stays REVOKED** (Sethu state is never undone) |

Steps 1 to 15 run only through consent requests (there is no present-at-the-gate path on the worker or school screen). The frontend's own Playwright suite covers the same flow, plus the login routing and the consent flow below: `cd frontend && npx playwright test` (mock backend only, see below; it runs one test at a time because the backend is shared). `docs/sethu-tests.md` has the live probes.

## Consent walkthrough: apply, request, choose, verify, change (about 8 min, mock mode)

The story end to end, with no curl. It reuses steps 1 and 2 (Police issues W-01, W-02, W-03), then:

| # | Log in as | Do | You should see |
|---|---|---|---|
| C1 | (login screen) | Click **Police reviewer**, then **Log in** | Fields fill with `police.reviewer` and dots; the Police screen opens, header shows "Police reviewer" and **Log out** |
| C2 | Greenfield Public School | Staff list W-01 Van driver, W-02 School staff, W-03 School staff (no names). **Request verification** on W-01 | A **Pending** row "Role, Over 18, Photo"; the button becomes **Request open** (disabled) |
| C3 | Worker W-01 | Inbox "Requests from schools": **Review** | Greenfield Public School "asks to see: Role, Over 18, Photo". **Cleared for child-facing work**, **National registry checked** and **Valid until** are ticked and locked; Role, Over 18, Photo are ticked. A note says the school needs the photo |
| C4 | Worker W-01 | Untick **Over 18**, **Approve** | "Approved for Greenfield Public School. Shared: Role, Photo." The request leaves the inbox |
| C5 | Greenfield Public School | **Refresh** (or wait about 4 s), then **Verify** on the Approved row | Big green **Cleared**. **What was shared**: cleared for child-facing work, national registry checked, Role Van driver, photo fingerprint, valid until. **No Over 18**. No reason, no credential id |
| C6 | W-02, then school | School asks W-02; W-02 presses **Decline** | School row **Declined**, no **Verify**; the school may ask again |
| C7 | Police, W-01, school | Police **Approve** C-102 (W-01 **SUSPENDED**). School asks W-01 again. W-01 opens it | W-01 is told plainly "Your clearance is currently suspended", **Approve** is disabled (Decline works). The school only sees **Pending**, never why |
| C8 | Greenfield Public School | **Run nightly check now** | W-01's row: red **Not currently cleared** (the check kept in C5). No reason |
| C9 | Police, W-01, school | Police **Approve** C-103 (acquittal). W-01 **Approve**s the open request. School **Verify** | W-01 **ACTIVE**; school shows **Cleared** again |
| C10 | W-03, school, police | Do C2 to C5 for W-03 first (so the school holds a check). Police **Approve** C-104 (conviction) | W-03 **REVOKED**. School **Run nightly check now**: W-03 **Not currently cleared**. W-03's wallet says the clearance was revoked. Police **Issue** on W-03 is refused (409 CONVICTED): after release the worker is still not cleared |
| C11 | Police | W-03's row: "A new credential — revoke is permanent, so the old one stays revoked." Press **Issue after PCC** (reference `SIM-PCC-W-03/2026`, synthetic, app database only) | W-03 **ACTIVE** with a **new** credential; the old one stays revoked. Sethu calls panel shows the issue |
| C12 | School, W-03, school | **Run nightly check now**: W-03 is still **Not currently cleared** (the kept check is of the old credential). **Request verification** on W-03, W-03 **Approve**s, school **Verify**, then nightly again | **Cleared**, and the nightly check now says **Cleared** |

- **Issue after PCC** only appears for a revoked worker. It sends the header `X-Avita-Role: police`, a demo-level gate, not authentication (`docs/api.md`).
- A worker whose clearance is suspended, revoked or expired cannot approve; the backend refuses with 409 and the request stays pending (shown as plain sentences, never raw codes).
- **Reset demo** clears requests, school records and calls and puts cases back; W-03 stays revoked, or active after a PCC.

## Live rehearsal (P1 only)

Same walkthrough, against real Sethu. In a **new** Git Bash window:

1. Paste this line **on its own**, then type the key (nothing is shown):
   `read -rsp "Sethu API key: " SETHU_API_KEY; echo; export SETHU_API_KEY`
2. `scripts/run.sh live rehearsal1` (a new name gives a fresh database `avita-live-rehearsal1.db`; use `demo` for the real demo).
3. Check the terminal says `"sethu_mode":"live"`, then walk steps 1 to 15.

What differs in live mode:
- Each Sethu write waits **at least 5 s**: buttons show a spinner. Do not click twice; the app never retries on its own.
- A full walkthrough spends about **4 credentials** (3 issues + 1 from the unapproved-issuer attack). Every **Re-issue**, **Issue after PCC** or extra unapproved-issuer run spends one more. Quota: 500, lifetime.
- In the consent flow, **Approve** (builds the presentation) and **Issue after PCC** are Sethu writes and can take about 5 s: the button shows a spinner. Do not click twice.
- **Revoke is permanent on Sethu.** W-03's revoked credential stays revoked; a fresh database issues W-03 a new one (probe T9).
- On "Sethu timed out", wait and reload the Police tab before acting again: the action may have gone through.
- **Never run `npx playwright test` / `npm run test:e2e` while a live backend is up.** It resets the demo and issues credentials.
