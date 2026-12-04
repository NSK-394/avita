# Sethu IDs

Public identifiers on Sethu, created by P1 by hand. Not secrets: DIDs and schema IDs are meant to be resolved by anyone. Never put the API key here.

## DIDs

| Label | DID | Subject type | Role | Created |
|---|---|---|---|---|
| `avita-police` | `did:sethu:3f6294007e834024eb45c340f8482b13` | Organization | issuer | 2026-12-03 |
| `avita-rogue-issuer` | `did:sethu:749ddd25e7a3fdc8b7ec3c6bc5deb766` | Organization | none (no issuer slot until it calls `POST /v1/issuers`) | 2026-12-03 |
| `avita-worker-01` | `did:sethu:d58bc470fb2e0e67f779177e24ebf702` | Human | holder | 2026-12-03 |
| `avita-worker-02` | `did:sethu:3bf85e3c5f07d56fd765ffb698a46ca6` | Human | holder | 2026-12-03 |
| `avita-worker-03` | `did:sethu:19e1406bf25448f21c2687c3b544548a` | Human | holder | 2026-12-03 (second try; the first answered 429) |
| spare probe holder (label not yet confirmed by P1) | `did:sethu:509b46a094b8bcebd8b89ee6690c8ea1` | Human | holder | 2026-12-04. Used by probes T0-T12: holds a revoked, an expired and a rogue-issued credential. Never use it in the demo |

Warm-up DIDs (Tech Club, Student Asha) are left untouched.

## Schemas

| Schema ID | Version | Status | Disclosable |
|---|---|---|---|
| `avita-clearance-v1` | 1.0 | **active** (approved by organiser; `GET` 200, 2026-12-04) | `role_scope`, `age_18_plus`, `photo_sha256` |
| `avita-clearance-v2` | 2.0 | **active** (approved by organiser; `GET` 200, 2026-12-04) | `role_scope`, `age_18_plus`, `photo_sha256` (+ always-shown `national_registry_checked`) |

## Issuer approvals

| Issuer DID | Schema | Status |
|---|---|---|
| `avita-police` | `avita-clearance-v1` | **Approved** (probe P1, 2026-12-04 10:12 IST) |
| `avita-police` | `avita-clearance-v2` | **Approved** (probe P0, 2026-12-04 09:56 IST) |
| `avita-rogue-issuer` | `avita-clearance-v1` | **Approved** (probe T10, 2026-12-04). Asked as a deliberately untrusted issuer. The organiser approved it, so Sethu issues and verifies its credentials (`valid=True`); only Avita's police allow-list rejects it. That is the demo point: the app validates issuers, the chain is a ledger |
