# Sethu live probe results

One line per live run, run by P1 (`tests/sethu_probe.py`, `SETHU_MODE=live`, `--confirm`). Result is PASS (Sethu behaved as expected), FAIL (it did not) or BLOCKED (could not run).

| When (IST) | Test | Expectation | Result | Evidence (check names / status codes, no secrets) |
|---|---|---|---|---|
| 2026-12-03, evening | `POST /v1/session` on `https://api.13-126-76-180.sslip.io` (one-off quota script, since removed) | 200 with a session token (spec `createSession`) | FAIL | HTTP 404, body had no Sethu `error.code`, so the route is not served on the API host. One attempt only. Quotas read from the console Usage panel instead |
| 2026-12-03, evening | Console → Usage panel (read by P1) | Lifetime quotas visible | PASS | dids 2/50, active_dids 2/20, issuer_dids 1/5, schemas 1/10, credentials 1/500 |
