# Sethu live probe results

One line per live run, run by P1 (`tests/sethu_probe.py`, `SETHU_MODE=live`, `--confirm`). Result is PASS (Sethu behaved as expected), FAIL (it did not) or BLOCKED (could not run).

Probes: `.venv/Scripts/python -m tests.sethu_probe --holder <spare DID> --confirm` (T0-T10, about 3 min, at most 3 credentials), then hours later `--reverify --confirm` (T11). Without `--confirm` it prints the plan and sends nothing. The same script passes in full against the mock (`tests/test_probe_against_mock.py`).

| When (IST) | Test | Expectation | Result | Evidence (check names / status codes, no secrets) |
|---|---|---|---|---|
| 2026-12-03, evening | `POST /v1/session` on `https://api.13-126-76-180.sslip.io` (one-off quota script, since removed) | 200 with a session token (spec `createSession`) | FAIL | HTTP 404, body had no Sethu `error.code`, so the route is not served on the API host. One attempt only. Quotas read from the console Usage panel instead |
| 2026-12-03, evening | 5 × `POST /v1/dids` back to back (curl) | 201 each | PASS 4, then 429 | First 4 → 201 (see `sethu-ids.md`). 5th → 429 `RATE_LIMITED` "too many writes; retry in 3 s": a burst limit on writes, separate from the ~60 calls/min. Nothing created |
| 2026-12-03, evening | `POST /v1/dids` for `avita-worker-03`, once, after the 429 | 201 | PASS | `did:sethu:19e1406bf25448f21c2687c3b544548a`, Ed25519 key in the DID document. A single retry after the burst limit worked; no loop |
| 2026-12-03, evening | Console → Usage panel (read by P1) | Lifetime quotas visible | PASS | dids 2/50, active_dids 2/20, issuer_dids 1/5, schemas 1/10, credentials 1/500 |
| 2026-12-04 | `GET /v1/schemas/avita-clearance-v1` and `-v2` (read-only) | `status` active after organiser approval | PASS | Both 200, `"status":"active"` |
| 2026-12-04 | 3 × `POST /v1/issuers` 5 s apart: police → v1, police → v2, rogue → v1 | 201, status `Requested`, `decided_by` null | PASS | All 3 → 201 `Requested`. No 429 with 5 s spacing. Rogue now holds issuer slot 3/5 (ASSUMED until the Usage panel is re-read) |
