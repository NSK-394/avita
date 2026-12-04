# Sethu quotas

Lifetime quotas for our team. Deactivated DIDs still count in `dids`; waiting does not reset anything. Claude does not call Sethu.

**Source:** Sethu console → **Usage** panel, read by P1. The spec's API route for this (`GET /v1/account`) needs a console session, and `POST /v1/session` answers 404 on `api.13-126-76-180.sslip.io` (see `sethu-tests.md`), so the console panel is the source. Re-read it before every batch of live writes.

## Current use

| Quota (spec name) | Console label | Used | Limit | Left | As of |
|---|---|---|---|---|---|
| `dids` | DIDs created (deactivated ones count) | 2 | 50 | 48 | 3 Dec 2026, evening |
| `active_dids` | Active DIDs | 2 | 20 | 18 | 3 Dec 2026, evening |
| `issuer_dids` | Issuer DIDs | 1 | 5 | 4 | 3 Dec 2026, evening |
| `schemas` | Schemas | 1 | 10 | 9 | 3 Dec 2026, evening |
| `credentials` | Credentials issued | 1 | 500 | 499 | 3 Dec 2026, evening |

The used slots match the warm-up assignment step for step: Tech Club issuer DID, Student Asha holder DID, event-pass schema, one pass. **ASSUMED**: P1 to confirm. Leave those DIDs alone: deactivating is final and frees no `dids` slot.

## What spends a slot (spec v0.1.0, `createDid`, `setDidRole`, `requestIssuer`)

| Quota | Spent by |
|---|---|
| `dids` | Every `POST /v1/dids`, forever (deactivated included) |
| `active_dids` | Every DID not deactivated |
| `issuer_dids` | A DID with role `issuer`, **or** one that has called `POST /v1/issuers`. Role is a platform note and grants nothing: issuing needs operator approval per (DID, schema) |
| `schemas` | Every `POST /v1/schemas` |
| `credentials` | Every issued credential |

## Avita DIDs (all 5 created 3 Dec; IDs in `sethu-ids.md`)

Expected use now, from our own records (**ASSUMED** until P1 re-reads the Usage panel): `dids` 7/50, `active_dids` 7/20, `issuer_dids` 3/5 (warm-up issuer, `avita-police`, and `avita-rogue-issuer` since its `POST /v1/issuers` on 4 Dec).

| DID label | Role | Issuer slot | Demo purpose |
|---|---|---|---|
| `avita-police` | issuer | yes | Simulated police unit. Requests issuer approval for schema v1, then v2 (same DID, no new slot) |
| `avita-rogue-issuer` | none | yes, once it calls `POST /v1/issuers` | "Unapproved issuer" attack. If the operator approves it on chain, Sethu issues and verifies its credential, and **our app** rejects it because it is not on the police allow-list (judging cue 5: the app validates issuers, the chain is a ledger). If not approved, Sethu refuses at issuance (403 `ISSUER_NOT_APPROVED`): still a rejection, but Sethu's, not ours |
| `avita-worker-01` | holder | no | Van driver: chargesheet + approval → suspend → acquittal → reinstate |
| `avita-worker-02` | holder | no | Teacher: clean record; selective disclosure and derived answers |
| `avita-worker-03` | holder | no | Conviction → revoke (permanent) |
| School (verifier) | none | n/a | Needs no DID: `POST /v1/verify` is public, `audience` is any string |

Replay-at-a-second-school and impostor attacks need no extra DIDs: replay uses a second `audience`; impostor is an app-level check.

## Budget totals

| Quota | Used now | Avita adds | After | Limit | Spare |
|---|---|---|---|---|---|
| `dids` | 2 | 5 | 7 | 50 | 43 |
| `active_dids` | 2 | 5 | 7 | 20 | 13 |
| `issuer_dids` | 1 | 2 | 3 | 5 | 2 |
| `schemas` | 1 | 2 (v1, v2) | 3 | 10 | 7 |
| `credentials` | 1 | 60 at most | 61 | 500 | 439 |

Credentials: one full demo run issues about 7 (3 clearances, 1 rogue, 1 v2 re-issue, 1 name-change re-issue, 1 spare). 60 covers the live demo plus 7 rehearsals.

## Rules for live writes

1. Create each DID **once**, with the label above. Labels are unique per team: a repeat `POST /v1/dids` with the same label answers 409 `CONFLICT` naming the existing DID, so a retry cannot spend a second slot (spec, `createDid`).
2. Rehearsals reuse these DIDs. Never create DIDs per run.
3. A revoke is permanent for that credential, and the app then refuses any new clearance for that worker (409 `CONVICTED`, survives `/reset`). So each live rehearsal starts from a **fresh database file** (`AVITA_DB_PATH=avita-live-r2.db`, `-r3`, ...), which gives worker-03 a fresh credential on the same DID. VERIFIED 4 Dec (probe T9): Sethu issues to a DID whose earlier credential was revoked.
4. The live probe run of 4 Dec spent 3 credentials (T0, T9, T10), so `credentials` is about 4/500 (ASSUMED until the Usage panel is re-read).
4. Ask the organisers early: schema v1 and v2 approval, then issuer approval for `avita-police` (and `avita-rogue-issuer`, saying it is for an attack demo). Both need an operator.
5. Before each live session, re-read the Usage panel; stop if any "Left" is below what the session plans to use.
