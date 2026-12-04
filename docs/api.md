# Avita backend API (contract with P2)

Status: **mock and live modes both work** (live client: Phase 7). Every sample below is a real response from the running app in mock mode (long tokens shortened with `...`). Live mode keeps the same requests and responses; only the Sethu calls behind them become real. In live mode each Sethu write waits until 5 s after the previous one, so issue, approve and status buttons can take up to ~5 s: show a spinner.

## Run it

```bash
cd setu-hackathon
.venv/Scripts/python -m uvicorn app.main:create_app --factory --reload --port 8000
```

- Base URL: `http://127.0.0.1:8000`. Interactive docs: `http://127.0.0.1:8000/docs`.
- CORS allows `http://localhost:5173` and `http://localhost:3000` (and the `127.0.0.1` forms). Another origin: set `AVITA_CORS_ORIGINS=http://localhost:4200` in `.env` (comma-separated).
- Mock mode needs no key and no network. **Restarting the server starts a fresh demo**: a fresh mock Sethu, so credentials, school records, the call log and cases are reset (workers stay). App state lives in `avita-mock.db` (live mode uses `avita-live.db`).
- All bodies are JSON. Times: `issued_at`, `checked_at` are ISO 8601 with offset; `valid_until` is `YYYY-MM-DDTHH:MM:SSZ` (UTC).

## Rules for the UI (please keep these)

1. **A school screen shows only "Cleared" or "Not currently cleared".** Never a reason, never "suspended" or "revoked". `/verify` and `/nightly-check` don't return reasons on purpose. Reasons exist only in `/attacks/*` (the judges' panel).
2. **The school screen never calls `/workers`.** That's the police/admin view and has display names. What a school knows comes from `/verify` and `/disclosed`.
3. Everything is **SIMULATED**: show a "SIMULATED police unit" label on the police screen.

## Who's who

| | Value |
|---|---|
| Workers | `W-01` Test Driver 01 (`school_transport`), `W-02` Test Teacher 02 (`school_staff`), `W-03` Test Staff 03 (`school_staff`) |
| School A (main verifier) | audience `school:greenfield-public-school` (`school_id` `greenfield-public-school`, for consent requests) |
| School B (replay attack) | audience `school:riverside-school` (`school_id` `riverside-school`) |
| Claims a worker can choose to show | `role_scope`, `age_18_plus`, `photo_sha256` |
| Always shown | `cleared_child_facing`, `national_registry_checked` (v2 only), `valid_until` |
| The school requires | `photo_sha256`. Without it the result is "not cleared" (the photo binds the credential to the person at the gate) |

## Errors (every endpoint)

```json
{"error": {"code": "WORKER_NOT_FOUND", "message": "no worker W-99"}}
```

| Status | When |
|---|---|
| 403 | `ORIGIN_NOT_ALLOWED`: a POST from a page whose origin is not in the CORS list (see Run it). Consent requests: `NOT_REQUEST_WORKER`, `NOT_REQUEST_SCHOOL`, `NOT_POLICE` |
| 404 | `WORKER_NOT_FOUND`, `CASE_NOT_FOUND`, `UNKNOWN_ATTACK`. Consent requests: `REQUEST_NOT_FOUND`, `SCHOOL_NOT_FOUND` |
| 409 | `NO_CREDENTIAL` (issue one first), `CONVICTED` (no new clearance after a revoke, even after `/reset`; a PCC re-issue lifts it), `SUSPENDED` (reinstate before issuing again; also refuses a consent approval), `FLAG_ONLY` (FIR), `ALREADY_APPLIED`, or Sethu's `CONFLICT`. Consent requests: `REQUEST_OPEN`, `REQUEST_NOT_PENDING`, `REQUEST_NOT_APPROVED`, `NOT_REVOKED`, `REVOKED`, `EXPIRED` |
| 422 | `VALIDATION_FAILED` with an `errors` list, e.g. `"body.schema_version: Input should be 'v1' or 'v2'"` |
| 4xx/5xx with `"source": "sethu"` | Sethu refused, e.g. `409 CONFLICT` "a revoked credential cannot be reinstated". Live mode only: `429 RATE_LIMITED` (still limited after one wait), `503 SETHU_UNREACHABLE`, `504 SETHU_TIMEOUT` (the call may have gone through: refresh `/workers` before pressing again), `502` for any other Sethu failure |

---

## Demo flow (the order the screens use)

1. Police: `POST /credentials/issue` for W-01, W-02, W-03.
2. School: `POST /challenges` → nonce.
3. Worker: `POST /presentations` with that nonce and the claims they choose.
4. School: `POST /verify` → **Cleared**. The school keeps it (`GET /disclosed`).
5. Police: `GET /cases` → approve the chargesheet (`POST /cases/C-102/approve`).
6. School: `POST /nightly-check` → W-01 **Not currently cleared**, with no new presentation from the worker.
7. Police: approve the acquittal (`C-103`) → nightly → **Cleared** again.
8. Judges' panel: `POST /attacks/{name}` for each of the 5 attacks → all rejected; `GET /calls` shows the Sethu calls.

Consent flow (additive, see "Consent requests"): steps 2 to 4 can instead go through a request.

- School: `POST /requests` (which claims it asks for) → worker: `GET /requests?worker=W-01` → `POST /requests/{id}/approve` with the claims the worker chooses (or `/decline`) → school: `POST /requests/{id}/verify` → **Cleared**, with only the chosen claims plus the always-shown ones.
- Worker's wallet: `GET /wallet/W-01`. A suspended, revoked or expired worker gets `409` on approve; the school just sees the request stay pending.
- PCC re-issue: after the conviction (`C-104`), police: `POST /credentials/issue-after-pcc` (header `X-Avita-Role: police`) → W-03 holds a **new** credential, the old one stays revoked → new request, approve, verify → **Cleared**, and the nightly check follows.

---

## Police / admin

### `GET /workers`

```json
[
  {
    "worker_ref": "W-01",
    "display_name": "Test Driver 01",
    "role_scope": "school_transport",
    "did": "did:sethu:d58bc470fb2e0e67f779177e24ebf702",
    "credential": {
      "credential_id": "urn:uuid:811ce849-25cb-5658-a941-922f46881a97",
      "schema_id": "avita-clearance-v2",
      "issuer_did": "did:sethu:3f6294007e834024eb45c340f8482b13",
      "issued_at": "2026-12-04T10:00:00+00:00",
      "valid_until": "2027-12-04T10:00:00Z",
      "status": "suspended"
    },
    "last_school_check": {
      "kind": "nightly",
      "audience": "school:greenfield-public-school",
      "result": "not_cleared",
      "at": "2026-12-04T10:00:00+00:00"
    }
  }
]
```

- `credential` is `null` before issuance. `credential.status`: `active` | `suspended` | `revoked` | `expired`.
- `last_school_check` is `null` until a school checks the worker. `kind`: `onboarding` | `nightly`.

### `POST /credentials/issue` → 201

Request: `{"worker_ref": "W-01", "schema_version": "v2"}` (`schema_version` defaults to `v2`; `v1` is for the cutoff demo).

```json
{
  "worker_ref": "W-01",
  "credential": {
    "credential_id": "urn:uuid:811ce849-25cb-5658-a941-922f46881a97",
    "schema_id": "avita-clearance-v2",
    "issuer_did": "did:sethu:3f6294007e834024eb45c340f8482b13",
    "issued_at": "2026-12-04T10:00:00+00:00",
    "valid_until": "2027-12-04T10:00:00Z",
    "status": "active"
  }
}
```

Issuing again replaces the worker's current credential (e.g. v1 → v2). Errors: `404 WORKER_NOT_FOUND`, `409 CONVICTED` (the worker holds a revoked clearance; `/reset` does not lift this. To rehearse a conviction in mock mode, restart the server, which gives a fresh mock Sethu. A PCC re-issue, `POST /credentials/issue-after-pcc`, lifts the revocation it covers), `409 SUSPENDED` (the worker holds a suspended credential; reinstate first, so a re-issue never lifts a suspension), `422 VALIDATION_FAILED`.

### `POST /status/{worker_ref}/{action}`, action = `suspend` | `reinstate` | `revoke`

Manual override (normally the case approvals do this). No body. It acts on **every live credential the worker holds** (the current one first), so a school that still keeps an older credential's presentation also sees the change.

```json
{
  "worker_ref": "W-02",
  "action": "suspend",
  "credential": {"credential_id": "urn:uuid:0c1629f3-...", "schema_id": "avita-clearance-v2", "issuer_did": "did:sethu:3f62...", "issued_at": "...", "valid_until": "2027-12-04T10:00:00Z", "status": "suspended"}
}
```

Errors: `409 NO_CREDENTIAL`; reinstate after revoke:

```json
{"error": {"code": "CONFLICT", "message": "a revoked credential cannot be reinstated", "source": "sethu"}}
```

**Revoke is permanent**, even after `/reset`.

### `GET /cases`

```json
[
  {"case_id": "C-101", "worker_ref": "W-01", "event": "fir", "reference": "SIM-FIR-0101/2026", "effect": "flag", "state": "flag_only", "decided_at": null},
  {"case_id": "C-102", "worker_ref": "W-01", "event": "chargesheet", "reference": "SIM-CS-0102/2026", "effect": "suspend", "state": "pending_review", "decided_at": null},
  {"case_id": "C-103", "worker_ref": "W-01", "event": "acquittal", "reference": "SIM-JUDG-0103/2026", "effect": "reinstate", "state": "pending_review", "decided_at": null},
  {"case_id": "C-104", "worker_ref": "W-03", "event": "conviction", "reference": "SIM-JUDG-0104/2026", "effect": "revoke", "state": "pending_review", "decided_at": null}
]
```

`state`: `flag_only` (FIR: never changes the clearance) | `pending_review` | `applied`.

### `POST /cases/{case_id}/approve`

The reviewer's approval applies the case's effect.

```json
{
  "case": {"case_id": "C-102", "worker_ref": "W-01", "event": "chargesheet", "reference": "SIM-CS-0102/2026", "effect": "suspend", "state": "applied", "decided_at": "2026-12-04T10:00:00+00:00"},
  "credential": {"credential_id": "urn:uuid:811ce849-...", "schema_id": "avita-clearance-v2", "issuer_did": "did:sethu:3f62...", "issued_at": "...", "valid_until": "2027-12-04T10:00:00Z", "status": "suspended"}
}
```

Errors: `409 FLAG_ONLY` ("an FIR only flags the worker for review; it never changes the clearance"), `409 ALREADY_APPLIED`, `409 NO_CREDENTIAL` (case stays pending), `404 CASE_NOT_FOUND`.

---

## Worker wallet

### `POST /presentations` → 201

Request:

```json
{"worker_ref": "W-01", "audience": "school:greenfield-public-school", "disclose": ["role_scope", "photo_sha256"], "nonce": "6qHbwfet9_w6xLDHmHt-EgjN"}
```

- `disclose`: any of `role_scope`, `age_18_plus`, `photo_sha256` (this is the selective-disclosure choice the worker makes on screen).
- `nonce`: the one from `POST /challenges`. If you omit it, the server makes a challenge for that audience and returns it.

```json
{
  "worker_ref": "W-01",
  "audience": "school:greenfield-public-school",
  "nonce": "6qHbwfet9_w6xLDHmHt-EgjN",
  "disclose": ["role_scope", "photo_sha256"],
  "format": "vc+sd-jwt",
  "presentation": "eyJhbGciOiJIUzI1NiIsImtpZCI6ImRpZDpzZXRodTozZjYyOTQwMDdlODM0...HDVW_bbN06-A"
}
```

Pass `presentation` to `/verify` unchanged (a QR code or copy-paste in the demo). Errors: `404 WORKER_NOT_FOUND`, `409 NO_CREDENTIAL`, `422 VALIDATION_FAILED` (e.g. `disclose: ["cleared_child_facing"]`).

---

## School

### `POST /challenges` → 201

Request: `{"audience": "school:greenfield-public-school"}`

```json
{"audience": "school:greenfield-public-school", "nonce": "6qHbwfet9_w6xLDHmHt-EgjN"}
```

Each nonce verifies **once**.

### `POST /verify`

Request: `{"presentation": "<from /presentations>", "audience": "school:greenfield-public-school", "nonce": "6qHbwfet9_w6xLDHmHt-EgjN", "worker_ref": "W-01"}`

`worker_ref` is who the school believes is at the gate (from its own staff list).

Cleared:

```json
{
  "verification_id": 1,
  "worker_ref": "W-01",
  "audience": "school:greenfield-public-school",
  "result": "cleared",
  "disclosed": {
    "cleared_child_facing": true,
    "national_registry_checked": true,
    "role_scope": "school_transport",
    "photo_sha256": "103efe8e26bd3e72eb3d985cd98fbba93415d7a59093087667f44d286038e33b"
  },
  "valid_until": "2027-12-04T10:00:00Z",
  "checked_at": "2026-12-04T10:00:00+00:00"
}
```

Not cleared (here: the same nonce used twice). The shape is the same for every failure, with no reason:

```json
{"verification_id": 2, "worker_ref": "W-01", "audience": "school:greenfield-public-school", "result": "not_cleared", "disclosed": {}, "valid_until": null, "checked_at": "2026-12-04T10:00:00+00:00"}
```

Show `disclosed` as "what the school learned". Note what's **missing**: no name, no date of birth, no address, no case history. `age_18_plus` is absent here because the worker didn't choose to show it.

### `POST /nightly-check`

Re-verifies every presentation a school kept, against Sethu's current status. The worker doesn't present again.

```json
{
  "checked_at": "2026-12-04T10:00:00+00:00",
  "checked": 1,
  "results": [{"audience": "school:greenfield-public-school", "worker_ref": "W-01", "result": "not_cleared"}]
}
```

### `GET /disclosed`

What each school holds after a successful check.

```json
[
  {
    "audience": "school:greenfield-public-school",
    "worker_ref": "W-01",
    "disclosed": {"cleared_child_facing": true, "national_registry_checked": true, "role_scope": "school_transport", "photo_sha256": "103efe8e..."},
    "verified_at": "2026-12-04T10:00:00+00:00"
  }
]
```

---

## Consent requests

The school asks, the worker decides what to show, the school checks. **Sethu has no verifier-initiated request API**, so a request is an Avita object (not a Sethu one). The school's single-use challenge (nonce + audience, the same thing `POST /challenges` makes) is its token. The server keeps the nonce and the presentation: **no request endpoint ever returns either**.

| School | `school_id` | `school_label` | audience |
|---|---|---|---|
| A | `greenfield-public-school` | Greenfield Public School | `school:greenfield-public-school` |
| B | `riverside-school` | Riverside School | `school:riverside-school` |

An unknown `school_id` answers `404 SCHOOL_NOT_FOUND` (same family as `WORKER_NOT_FOUND`).

`status`: `pending` (worker has not decided) → `approved` (worker chose what to show; the school may check) → `verified` (result `cleared`) or `rejected` (result `not_cleared`). Or `pending` → `declined`. A request is decided once and checked once.

### The request object

Every request endpoint returns this (a list endpoint returns an array of them). Times are ISO 8601 with offset; `valid_until` is `YYYY-MM-DDTHH:MM:SSZ`.

```json
{
  "request_id": 1,
  "school_id": "greenfield-public-school",
  "school_label": "Greenfield Public School",
  "audience": "school:greenfield-public-school",
  "worker_ref": "W-01",
  "requested_claims": ["role_scope", "age_18_plus", "photo_sha256"],
  "status": "pending",
  "disclose": null,
  "result": null,
  "disclosed": null,
  "valid_until": null,
  "created_at": "2026-12-04T10:00:00+00:00",
  "decided_at": null,
  "verified_at": null
}
```

| Field | Meaning |
|---|---|
| `requested_claims` | What the school asks to see. Any of `role_scope`, `age_18_plus`, `photo_sha256` |
| `disclose` | What the worker chose to show (`null` until approved) |
| `result`, `disclosed`, `valid_until`, `verified_at` | `null` until the school checks. After: `cleared` or `not_cleared`; `disclosed` holds the values on `cleared` and is `{}` on `not_cleared` (same as `/verify`); `valid_until` is `null` on `not_cleared` |

There is **never a reason** in a request: not for `not_cleared`, not for a refused approval. `requested_claims` and `disclose` are about the three claims a worker may choose. `cleared_child_facing`, `national_registry_checked` and `valid_until` are **always shown** (see below).

### `POST /requests` → 201

School asks about a worker. Request: `{"school_id": "greenfield-public-school", "worker_ref": "W-01"}`, optionally `"requested_claims": ["photo_sha256", "role_scope"]` (default: all three; duplicates are removed; must be non-empty and each one of the three). Answers the request object above.

Errors: `404 SCHOOL_NOT_FOUND`, `404 WORKER_NOT_FOUND`, `409 REQUEST_OPEN` (this school already has a `pending` or `approved` request for that worker; another school may still ask), `422 VALIDATION_FAILED`.

```json
{"error": {"code": "REQUEST_OPEN", "message": "this school already has an open request for W-01"}}
```

### `GET /requests?worker=W-01` or `GET /requests?school=greenfield-public-school`

Exactly one of the two, else `422 VALIDATION_FAILED` (`"query: give exactly one of worker or school"`).

- `worker=`: the worker's inbox. **Pending first, then newest first.**
- `school=`: that school's requests, newest first. The school screen uses this for its list; it contains no reasons.

Errors: `404 WORKER_NOT_FOUND`, `404 SCHOOL_NOT_FOUND`.

### `POST /requests/{request_id}/approve`

The worker decides what to show. Request: `{"worker_ref": "W-01", "disclose": ["photo_sha256", "role_scope"]}`. `disclose` is required; it must be a subset of the request's `requested_claims` (duplicates are removed). The server builds the presentation the same way `POST /presentations` does, with the request's nonce and audience, and keeps it for the school's check.

```json
{
  "request_id": 1, "school_id": "greenfield-public-school", "school_label": "Greenfield Public School",
  "audience": "school:greenfield-public-school", "worker_ref": "W-01",
  "requested_claims": ["role_scope", "age_18_plus", "photo_sha256"],
  "status": "approved", "disclose": ["photo_sha256", "role_scope"],
  "result": null, "disclosed": null, "valid_until": null,
  "created_at": "2026-12-04T10:00:00+00:00", "decided_at": "2026-12-04T10:00:00+00:00", "verified_at": null
}
```

| Status | Code | When |
|---|---|---|
| 404 | `REQUEST_NOT_FOUND` | no such request |
| 403 | `NOT_REQUEST_WORKER` | `worker_ref` is not the worker the request is about |
| 409 | `REQUEST_NOT_PENDING` | already approved, declined or checked |
| 422 | `VALIDATION_FAILED` | `disclose` has a claim the school did not request, or one outside the three, or an **always-shown** claim |
| 409 | `NO_CREDENTIAL` / `SUSPENDED` / `REVOKED` / `EXPIRED` | the worker's current credential cannot be presented. The request **stays pending** |

The always-shown claim error, as the server answers it:

```json
{"error": {"code": "VALIDATION_FAILED", "message": "the request is invalid", "errors": ["body.disclose: cleared_child_facing is always shown to the school; it cannot be chosen or hidden"]}}
```

If the Sethu call that builds the presentation fails, the request stays `pending` and the error comes back as for `/presentations` (`"source": "sethu"`).

### `POST /requests/{request_id}/decline`

Request: `{"worker_ref": "W-01"}`. Answers the request with `"status": "declined"` and `decided_at` set. Errors: `404 REQUEST_NOT_FOUND`, `403 NOT_REQUEST_WORKER`, `409 REQUEST_NOT_PENDING`.

### `POST /requests/{request_id}/verify`

The school checks. Request: `{"school_id": "greenfield-public-school"}`. It runs the same check as `POST /verify`: the police allow-list, holder and photo match, the schema v1 cutoff, the single-use nonce, and Sethu's status. A `cleared` result is kept as the school's record, so `/nightly-check` and `/disclosed` include it, and `last_school_check` on `/workers` is set.

Cleared (the worker chose `photo_sha256` and `role_scope`, not `age_18_plus`):

```json
{
  "request_id": 1, "school_id": "greenfield-public-school", "school_label": "Greenfield Public School",
  "audience": "school:greenfield-public-school", "worker_ref": "W-01",
  "requested_claims": ["role_scope", "age_18_plus", "photo_sha256"],
  "status": "verified", "disclose": ["photo_sha256", "role_scope"],
  "result": "cleared",
  "disclosed": {
    "cleared_child_facing": true,
    "national_registry_checked": true,
    "role_scope": "school_transport",
    "photo_sha256": "103efe8e26bd3e72eb3d985cd98fbba93415d7a59093087667f44d286038e33b"
  },
  "valid_until": "2027-12-04T10:00:00Z",
  "created_at": "2026-12-04T10:00:00+00:00", "decided_at": "2026-12-04T10:00:00+00:00", "verified_at": "2026-12-04T10:00:00+00:00"
}
```

Not cleared (here: the worker left the photo out, which the school requires). Same shape for every failure, with no reason:

```json
{
  "request_id": 3, "school_id": "greenfield-public-school", "school_label": "Greenfield Public School",
  "audience": "school:greenfield-public-school", "worker_ref": "W-02",
  "requested_claims": ["role_scope", "age_18_plus", "photo_sha256"],
  "status": "rejected", "disclose": ["role_scope"],
  "result": "not_cleared", "disclosed": {}, "valid_until": null,
  "created_at": "2026-12-04T10:00:00+00:00", "decided_at": "2026-12-04T10:00:00+00:00", "verified_at": "2026-12-04T10:00:00+00:00"
}
```

| Status | Code | When |
|---|---|---|
| 404 | `REQUEST_NOT_FOUND` | no such request |
| 403 | `NOT_REQUEST_SCHOOL` | `school_id` is not the school that made the request |
| 409 | `REQUEST_NOT_APPROVED` | still pending, declined, or already checked (a second check is refused; the nonce is single-use) |

### What a school learns, and what it never does

- `disclosed` has the always-shown claims plus **only** what the worker chose. `age_18_plus` is absent unless chosen. No name, date of birth, address or case history is ever in it.
- **Always shown** (cannot be chosen or hidden): `cleared_child_facing`, `national_registry_checked` (v2 credentials) and `valid_until`. Putting one in `disclose` is a `422`.
- The school screen still shows only "Cleared" / "Not currently cleared". A worker who is suspended, revoked or expired is told so on the **worker** screen (the `409` codes above); the school only sees the request stay `pending`.

### `GET /wallet/{worker_ref}`

What the worker's app shows. No display name. `credential` is the same object as in `/workers` (`null` before issuance; `status`: `active` | `suspended` | `revoked` | `expired`). Errors: `404 WORKER_NOT_FOUND`.

```json
{
  "worker_ref": "W-01",
  "role_scope": "school_transport",
  "credential": {
    "credential_id": "urn:uuid:811ce849-25cb-5658-a941-922f46881a97",
    "schema_id": "avita-clearance-v2",
    "issuer_did": "did:sethu:3f6294007e834024eb45c340f8482b13",
    "issued_at": "2026-12-04T10:00:00+00:00",
    "valid_until": "2027-12-04T10:00:00Z",
    "status": "active"
  }
}
```

### `POST /credentials/issue-after-pcc` → 201 (police)

A worker whose clearance was **revoked** (conviction) brings a police clearance certificate (PCC) and gets a **new** credential. It is never a reinstate: Sethu never clears a revocation, so the old credential stays revoked and a school's kept presentation of it keeps failing the nightly check.

Header **`X-Avita-Role: police`** is required, else `403 NOT_POLICE` (checked before the body). This is a **demo-level role gate, not authentication**: anyone can send the header. The server allows it in CORS.

Request: `{"worker_ref": "W-03", "pcc_reference": "SIM-PCC-W-03/2026", "schema_version": "v2"}` (`schema_version` defaults to `v2`). `pcc_reference` must match `^SIM-PCC-[A-Za-z0-9-]{1,32}/\d{4}$`: it is **synthetic**, kept in the app database only and **never sent to Sethu** (it appears in no `/calls` row).

```json
{
  "worker_ref": "W-03",
  "credential": {
    "credential_id": "urn:uuid:9190d1e1-0850-5317-9318-4fc6844932ad",
    "schema_id": "avita-clearance-v2",
    "issuer_did": "did:sethu:3f6294007e834024eb45c340f8482b13",
    "issued_at": "2026-12-04T10:00:00+00:00",
    "valid_until": "2027-12-04T10:00:00Z",
    "status": "active"
  },
  "pcc_reference": "SIM-PCC-W-03/2026"
}
```

Errors: `403 NOT_POLICE`, `422 VALIDATION_FAILED` (bad `pcc_reference` or `schema_version`), `404 WORKER_NOT_FOUND`, `409 NOT_REVOKED` (the worker's current credential is not revoked, e.g. active or suspended, or a PCC already lifted that revocation: one revocation is lifted once).

After a PCC, `409 CONVICTED` on `POST /credentials/issue` no longer applies to the revocation it lifted, also after `/reset`. A **new** revocation of the new credential blocks again until it has its own PCC. A conviction without a PCC stays blocked, even after `/reset`.

Verify the new credential the usual way: a new request, approve, verify. The school's kept record is replaced by the new presentation, so the nightly check turns **Cleared** again.

---

## Judges' panel

### `POST /attacks/{name}`

`name`: `edited-claim` | `replay` | `impostor` | `unapproved-issuer` | `forged`. Needs W-01 and W-02 issued first (else `409 NO_CREDENTIAL`). Each returns HTTP 200 with `rejected: true`:

```json
{
  "attack": "edited-claim",
  "what": "W-02, a teacher, edits the disclosed role_scope to school_transport to pass as a cleared van driver.",
  "rejected": true,
  "rejected_by": ["sethu"],
  "stage": "verification",
  "reasons": ["sethu:signature", "sethu:schema_match", "sethu:holder_binding"],
  "school_view": "not_cleared"
}
```

| Attack | `rejected_by` | `reasons` (mock; every `sethu:` reason here matches the live probes of 4 Dec) |
|---|---|---|
| `edited-claim` | `sethu` | `sethu:signature`, `sethu:schema_match`, `sethu:holder_binding` |
| `replay` (Greenfield's presentation at Riverside) | `sethu` | `sethu:holder_binding` |
| `impostor` (W-03 with W-01's credential) | `avita` | `avita:holder_mismatch`, `avita:photo_mismatch` |
| `unapproved-issuer` (rogue DID) | `avita` | `avita:issuer_not_trusted` |
| `forged` (re-signed with a non-police key) | `sethu` | `sethu:signature`, `sethu:holder_binding` |

- `stage` is `issuance` when Sethu refuses to issue at all (rogue DID not approved on chain: `reasons: ["sethu:ISSUER_NOT_APPROVED"]`).
- `rejected_by` is a list: `["sethu"]`, `["avita"]` or both. A good visual: "Blocked by Sethu" vs "Blocked by Avita".
- Which Sethu check trips on the **live** platform is confirmed in Phase 6; the shape stays the same.

Other `reasons` you may see: `sethu:suspension_status`, `sethu:revocation_status`, `sethu:validity_period`, `avita:challenge_reused`, `avita:unknown_challenge`, `avita:schema_v1_after_cutoff`, `avita:photo_not_disclosed`.

### `GET /calls?limit=100`

Sethu calls, newest first (default 100, max 500). Good for a "behind the scenes" ticker.

```json
[
  {
    "id": 23,
    "at": "2026-12-03T14:55:37+00:00",
    "mode": "mock",
    "op": "verify",
    "method": "POST",
    "path": "/v1/verify",
    "http_status": 200,
    "ok": true,
    "error_code": null,
    "summary": "failed: signature,holder_binding",
    "ref": "urn:uuid:0c1629f3-76db-5d07-97ca-5d43f5c61790",
    "duration_ms": 1
  }
]
```

`op`: `issue_credential` | `create_presentation` | `verify` | `suspend` | `reinstate` | `revoke`. `summary` for `verify` is `valid` or `failed: <checks>`. No tokens, claims or keys are ever logged.

### `POST /reset`

Clears the demo's app state. **Never touches Sethu**, so a revoked credential stays revoked.

```json
{
  "cleared": ["challenges", "school_records", "verifications", "verification_requests", "sethu_calls", "cases (back to seed)"],
  "kept": ["workers", "credentials: Sethu state is never undone, so a revoked credential stays revoked", "pcc_reissues: credential history, so a re-issue after a PCC stays on record"]
}
```

Consent requests are cleared (open ones included); the PCC history is kept. Restarting the server in mock mode clears both, with the credentials.

### `GET /health`

```json
{"status": "ok", "sethu_mode": "mock", "db": "ok", "version": "0.1.0"}
```
