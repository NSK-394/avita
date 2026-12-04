# Sethu live probe results

One line per live run, run by P1 (`tests/sethu_probe.py`, `SETHU_MODE=live`, `--confirm`). Result is PASS (Sethu behaved as expected), FAIL (it did not) or BLOCKED (could not run).

Probes: `.venv/Scripts/python -m tests.sethu_probe --holder <spare DID> --confirm` (T0-T10, about 3 min, at most 3 credentials), then hours later `--reverify --confirm` (T11), and `--holder <same DID> --disclosure <a still-valid credential ID> --confirm` (T12, selective disclosure, no credential spent). Without `--confirm` it prints the plan and sends nothing. The same script passes in full against the mock (`tests/test_probe_against_mock.py`).

| When (IST) | Test | Expectation | Result | Evidence (check names / status codes, no secrets) |
|---|---|---|---|---|
| 2026-12-03, evening | `POST /v1/session` on `https://api.13-126-76-180.sslip.io` (one-off quota script, since removed) | 200 with a session token (spec `createSession`) | FAIL | HTTP 404, body had no Sethu `error.code`, so the route is not served on the API host. One attempt only. Quotas read from the console Usage panel instead |
| 2026-12-03, evening | 5 × `POST /v1/dids` back to back (curl) | 201 each | PASS 4, then 429 | First 4 → 201 (see `sethu-ids.md`). 5th → 429 `RATE_LIMITED` "too many writes; retry in 3 s": a burst limit on writes, separate from the ~60 calls/min. Nothing created |
| 2026-12-03, evening | `POST /v1/dids` for `avita-worker-03`, once, after the 429 | 201 | PASS | `did:sethu:19e1406bf25448f21c2687c3b544548a`, Ed25519 key in the DID document. A single retry after the burst limit worked; no loop |
| 2026-12-03, evening | Console → Usage panel (read by P1) | Lifetime quotas visible | PASS | dids 2/50, active_dids 2/20, issuer_dids 1/5, schemas 1/10, credentials 1/500 |
| 2026-12-04 | `GET /v1/schemas/avita-clearance-v1` and `-v2` (read-only) | `status` active after organiser approval | PASS | Both 200, `"status":"active"` |
| 2026-12-04 | 3 × `POST /v1/issuers` 5 s apart: police → v1, police → v2, rogue → v1 | 201, status `Requested`, `decided_by` null | PASS | All 3 → 201 `Requested`. No 429 with 5 s spacing. Rogue now holds issuer slot 3/5 (ASSUMED until the Usage panel is re-read) |
| 2026-12-04 09:56 | P0: police approved for avita-clearance-v2 | Approved | PASS | status Approved |
| 2026-12-04 09:56 | T0: issue, present, verify | valid | PASS | urn:uuid:babab6b4-5fbb-4877-a308-1e2038294c4d; failed []; claims shown ['age_18_plus', 'cleared_child_facing', 'national_registry_checked', 'photo_sha256', 'role_scope'] |
| 2026-12-04 09:56 | T1: suspend, re-verify the same presentation | only suspension_status fails | PASS | failed ['suspension_status'] |
| 2026-12-04 09:56 | T2: reinstate, re-verify | valid | PASS | failed [] |
| 2026-12-04 09:56 | T4: replay: other audience, other nonce | holder_binding fails in both | PASS | other audience ['holder_binding']; other nonce ['holder_binding'] |
| 2026-12-04 09:56 | T8: edited claim, forged signature | both invalid | PASS | edited ['signature', 'schema_match', 'holder_binding']; forged ['signature', 'holder_binding'] |
| 2026-12-04 09:56 | T5: status list readable without our key | 200 and a compact JWS | PASS | sl-353707856d7d1abc9bb9f7032fd3fbb9: 932 characters |
| 2026-12-04 09:56 | T6: present with a DID that is not the subject | 404 | PASS | 404 NOT_FOUND |
| 2026-12-04 09:56 | T3: revoke, re-verify, reinstate | revocation_status fails; reinstate 409 CONFLICT | PASS | failed ['revocation_status']; reinstate 409 CONFLICT |
| 2026-12-04 09:56 | T7a: issue with valid_until in the past | 400, nothing issued | PASS | 400 VALIDATION_FAILED |
| 2026-12-04 09:56 | T9: re-issue to the same holder after a revoke | 201 | PASS | urn:uuid:9fd71c32-5353-42fd-986c-d0f23a7c5245 |
| 2026-12-04 09:56 | T7b: verify before and after valid_until | valid, then validity_period fails | PASS | before []; after ['validity_period'] |
| 2026-12-04 09:56 | T10: rogue issuer (chain status Approved) | Approved: Sethu accepts, Avita's allow-list rejects | PASS | urn:uuid:eaf03fb5-cc9e-46cc-9ca2-ef74d74af159; Sethu valid=True, failed [] |
| 2026-12-04 10:12 | P1: police approved for avita-clearance-v1 | Approved | PASS | status Approved |
| 2026-12-04 10:12 | T12a: selective disclosure, show ['role_scope', 'photo_sha256'] | schema_match passes; withheld claims stay hidden | PASS | failed []; claims shown ['cleared_child_facing', 'photo_sha256', 'role_scope'] |
| 2026-12-04 10:12 | T12b: selective disclosure, show nothing | schema_match passes; withheld claims stay hidden | PASS | failed []; claims shown ['cleared_child_facing'] |
| 2026-12-04 12:47 | T11: re-verify a presentation hours later | holder_binding still passes | PASS | made 2.9 h ago; holder_binding passed; all failed ['revocation_status'] |

**First live run (4 Dec):** all 13 PASS, 3 credentials (T0, T9, T10), no 429 and no 415 on the bodiless status POSTs. The mock matched live on every probe except one: in T8, an edited claim also fails `schema_match` on live (the mock fails only `signature` and `holder_binding`). Every probe so far disclosed all three claims, so whether a **withheld** claim fails `schema_match` was open until T12 (below): it does not.

**T12 (4 Dec, 10:12):** selective disclosure works on live Sethu. Withheld claims (even all three) leave `schema_match` passing and stay hidden; only the always-visible `cleared_child_facing` shows. So the T8 `schema_match` failure is specific to a disclosure the issuer's digests do not cover. The mock now does the same (`app/chain/mock.py`), and `docs/api.md` lists `sethu:schema_match` for the edited-claim attack. Holder for T0-T12: `did:sethu:509b46a094b8bcebd8b89ee6690c8ea1`.

**T11 (4 Dec, 12:47):** the T0 presentation, made at 09:56, was verified again 2.9 h later with its original nonce and audience. `holder_binding` still passes, so Sethu does not reject a key-binding JWT for its age, at least up to 2.9 h. The only failed check was `revocation_status`, because T3 revoked that credential. Two consequences:
- The nightly check works on live Sethu. It re-verifies stored presentations, and a status change still shows up (here, the revocation).
- Freshness is Avita's job: Sethu does not stop an old presentation from being replayed with its own nonce. Avita's single-use school challenge (`_use_challenge`) refuses a reused nonce at the gate. The nightly re-check (`consume=False`) only re-reads status.

Verified up to 2.9 h; an overnight gap is not yet. A Saturday-morning re-run (about 23 h) covers the real nightly gap.
