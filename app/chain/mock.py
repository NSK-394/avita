"""Deterministic in-memory Sethu for SETHU_MODE=mock and every test. No network.

API level: the spec's request fields, response bodies, error statuses and
codes, and the verify report's checks in spec order.
Token level: standard SD-JWT (see sdjwt.py), so token edits made by the attack
demos break the same things here as on live tokens.

Not real crypto: signatures are HMAC-SHA256 with keys derived from a fixed
seed. Which check a given attack trips on the real Sethu is ASSUMED until the
live probes (docs/sethu-tests.md). Here, a disclosure whose digest is not in
the signed `_sd` list fails `signature`.
"""
from __future__ import annotations

import hashlib
import hmac
import re
import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any

from app.chain import ids, schemas
from app.chain.base import SethuError
from app.chain.sdjwt import SdJwt, b64e, digest, make_disclosure, read_disclosure, read_jws, split, to_json_b64

_NS = uuid.UUID("6f1c2a52-6a41-4bde-9a8c-2f0f3c1d7a90")
_TIME_FMT = "%Y-%m-%dT%H:%M:%SZ"
_RESERVED = {"iss", "sub", "jti", "iat", "type", "schema_id", "validUntil", "status", "_sd", "_sd_alg"}


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _check(check: str, passed: bool, detail: str) -> dict:
    return {"name": check, "passed": passed, "detail": detail}  # pii-ok: Check.name in the spec is a check name


def validate_claims(schema: dict, claims: dict[str, Any], *, partial: bool) -> list[str]:
    """Problems with `claims` under `schema` (names only, never values). partial: skip `required`."""
    problems = [] if partial else [f"{c} is required" for c in schema["required"] if c not in claims]
    for claim, value in claims.items():
        rule = schema["properties"].get(claim)
        if rule is None:
            continue  # JSON Schema allows extra properties unless additionalProperties is false
        kind = rule.get("type")
        if kind == "boolean" and not isinstance(value, bool):
            problems.append(f"{claim} must be a boolean")
        elif kind == "string" and not isinstance(value, str):
            problems.append(f"{claim} must be a string")
        elif "const" in rule and value != rule["const"]:
            problems.append(f"{claim} has the wrong constant")
        elif "enum" in rule and value not in rule["enum"]:
            problems.append(f"{claim} is not one of the allowed values")
        elif "pattern" in rule and not re.search(rule["pattern"], value):
            problems.append(f"{claim} does not match its pattern")
    return problems


def _parse_time(text: str) -> datetime:
    return datetime.strptime(text, _TIME_FMT).replace(tzinfo=timezone.utc)


@dataclass
class _Credential:
    credential_id: str
    issuer_did: str
    holder_did: str
    schema_id: str
    token: str
    revoked: bool = False
    suspended: bool = False

    def status(self) -> dict:
        return {"revoked": self.revoked, "suspended": self.suspended}


class MockSethu:
    mode = "mock"

    def __init__(self, *, clock: Callable[[], datetime] = utc_now, seed: str = "avita-mock") -> None:
        self._clock = clock
        self._seed = seed
        self._counter = 0
        self._dids: dict[str, bool] = {}  # the team's wallet: did -> active
        self._schemas: dict[str, dict] = {}  # schema_id -> definition + "status"
        self._approved: set[tuple[str, str]] = set()  # (issuer_did, schema_id) approved on chain
        self._credentials: dict[str, _Credential] = {}

    # --- set-up: what P1 and the organisers do in the console -----------------

    def add_did(self, did: str, *, active: bool = True) -> None:
        self._dids[did] = active

    def add_schema(self, schema_id: str, definition: dict, *, status: str = "active") -> None:
        self._schemas[schema_id] = {**definition, "status": status}

    def approve_issuer(self, did: str, schema_id: str) -> None:
        self._approved.add((did, schema_id))

    def issuer_status(self, issuer_did: str, schema_id: str) -> dict:
        """The chain's issuer record (spec `getIssuer`). The mock knows only approved pairs."""
        if (issuer_did, schema_id) not in self._approved:
            raise SethuError(404, "NOT_FOUND", "no issuer record for this DID and schema")
        return {"issuer_did": issuer_did, "schema_id": schema_id, "status": "Approved"}

    # --- SethuClient ---------------------------------------------------------

    def issue_credential(
        self, *, issuer_did: str, schema_id: str, holder_did: str, claims: dict[str, Any], valid_until: str
    ) -> dict:
        schema = self._schemas.get(schema_id)
        if schema is None or schema["status"] != "active":
            raise SethuError(409, "SCHEMA_NOT_APPROVED")
        if issuer_did not in self._dids:
            raise SethuError(404, "NOT_FOUND", "issuer_did is not one of the team's DIDs")
        if (issuer_did, schema_id) not in self._approved:
            raise SethuError(403, "ISSUER_NOT_APPROVED")
        if not self._dids.get(holder_did, False):
            raise SethuError(400, "VALIDATION_FAILED", "holder_did does not resolve or is deactivated")
        problems = validate_claims(schema, claims, partial=False)
        if problems:
            raise SethuError(400, "VALIDATION_FAILED", "; ".join(problems))
        try:
            until = _parse_time(valid_until)
        except (TypeError, ValueError):
            raise SethuError(400, "VALIDATION_FAILED", "valid_until must be YYYY-MM-DDTHH:MM:SSZ") from None
        now = self._clock()
        if until <= now:
            raise SethuError(400, "VALIDATION_FAILED", "valid_until must be later than now")

        n = self._next()
        credential_id = f"urn:uuid:{uuid.uuid5(_NS, f'{self._seed}|credential|{n}')}"
        status = {purpose: {"list_id": self._list_id(issuer_did, schema_id, purpose), "index": n}
                  for purpose in ("revocation", "suspension")}
        disclosable = schema["disclosable"]
        disclosures = [make_disclosure(self._salt(n, c), c, claims[c]) for c in disclosable if c in claims]
        payload = {
            "iss": issuer_did,
            "sub": holder_did,
            "jti": credential_id,
            "iat": int(now.timestamp()),
            "type": ["VerifiableCredential", schema["credential_type"]],
            "schema_id": schema_id,
            "validUntil": until.strftime(_TIME_FMT),
            "status": status,
            "_sd_alg": "sha-256",
            "_sd": sorted(digest(d) for d in disclosures),
            **{c: v for c, v in claims.items() if c not in disclosable},
        }
        jws = self._jwt({"alg": "HS256", "typ": "vc+sd-jwt", "kid": f"{issuer_did}#key-1"}, payload, issuer_did)
        token = str(SdJwt(jws, disclosures))
        self._credentials[credential_id] = _Credential(credential_id, issuer_did, holder_did, schema_id, token)
        return {
            "credential_id": credential_id,
            "format": "vc+sd-jwt",
            "issuer_did": issuer_did,
            "holder_did": holder_did,
            "schema_id": schema_id,
            "credential": token,
            "status": status,
            "created_at": int(now.timestamp() * 1000),
        }

    def create_presentation(
        self, *, credential_id: str, holder_did: str, disclose: list[str], nonce: str, audience: str
    ) -> dict:
        cred = self._credentials.get(credential_id)
        if cred is None or holder_did not in self._dids or cred.holder_did != holder_did:
            raise SethuError(404, "NOT_FOUND", "holder_did is not the credential's subject in this team")
        undisclosable = sorted(set(disclose) - set(self._schemas[cred.schema_id]["disclosable"]))
        if undisclosable:
            raise SethuError(400, "VALIDATION_FAILED", f"not disclosable: {', '.join(undisclosable)}")
        for label, value in (("nonce", nonce), ("audience", audience)):
            if not isinstance(value, str) or not 1 <= len(value) <= 512:
                raise SethuError(400, "VALIDATION_FAILED", f"{label} must be 1-512 characters")
        full = split(cred.token)
        chosen = SdJwt(full.jws, [d for d in full.disclosures if read_disclosure(d)[1] in disclose])
        kb_payload = {"iat": int(self._clock().timestamp()), "nonce": nonce, "aud": audience, "sd_hash": digest(chosen.body)}
        chosen.kb = self._jwt({"alg": "HS256", "typ": "kb+jwt"}, kb_payload, holder_did)
        return {"format": "vc+sd-jwt", "presentation": str(chosen)}

    def verify(self, credential: str, *, nonce: str | None = None, audience: str | None = None) -> dict:
        report: dict[str, Any] = {
            "valid": False, "format": None, "issuer": None, "holder": None,
            "schema_id": None, "credential_id": None, "claims": None, "checks": [],
        }
        try:
            if not credential.isascii():  # a real SD-JWT is base64url, '.' and '~' only
                raise ValueError("not ASCII")
            sd = split(credential)
            _header, payload, signing_input, signature = read_jws(sd.jws)
            disclosed = [read_disclosure(d) for d in sd.disclosures]
            listed = payload.get("_sd") or []
            if not (isinstance(listed, list) and all(isinstance(x, str) for x in listed)
                    and all(isinstance(payload.get(k), (str, type(None))) for k in ("iss", "sub", "jti", "schema_id"))):
                raise ValueError("payload fields have the wrong types")  # else a crafted token crashes verify
        except (ValueError, TypeError, RecursionError):
            report["checks"] = [_check("format", False, "not a credential Sethu can read")]
            return report

        issuer, holder = payload.get("iss"), payload.get("sub")
        schema_id, credential_id = payload.get("schema_id"), payload.get("jti")
        report.update(format="vc+sd-jwt", issuer=issuer, holder=holder, schema_id=schema_id, credential_id=credential_id)
        claims = {k: v for k, v in payload.items() if k not in _RESERVED}
        claims.update({claim: value for _salt, claim, value in disclosed})

        signed = issuer in self._dids and hmac.compare_digest(signature, self._sign(issuer, signing_input))
        digests_ok = set(map(digest, sd.disclosures)) <= set(payload.get("_sd") or [])
        schema = self._schemas.get(schema_id)
        schema_problems = validate_claims(schema, claims, partial=True) if schema else ["schema not found"]
        if not digests_ok:  # live Sethu, probe T8 (4 Dec): an edited disclosure fails schema_match too; withheld ones do not (T12)
            schema_problems = [*schema_problems, "a disclosed claim is not covered by the issuer's digests"]
        try:
            in_period = self._clock() <= _parse_time(payload.get("validUntil"))
        except (TypeError, ValueError):
            in_period = False
        cred = self._credentials.get(credential_id)

        checks = [
            _check("format", True, "vc+sd-jwt"),
            _check("signature", signed and digests_ok,
                   "issuer signature and disclosure digests match" if signed and digests_ok
                   else "issuer signature does not verify" if not signed
                   else "a disclosure does not match the signed digests"),
            _check("issuer_did_active", self._dids.get(issuer, False), "issuer DID resolves and is active"),
            _check("issuer_approved", (issuer, schema_id) in self._approved, "issuer approved on chain for the schema"),
            _check("schema_match", not schema_problems, "; ".join(schema_problems) or "claims match the schema"),
            _check("validity_period", in_period, "within validUntil" if in_period else "outside validUntil"),
            _check("revocation_status", cred is not None and not cred.revoked,
                   "not revoked" if cred and not cred.revoked else "revoked or no status entry"),
            _check("suspension_status", cred is not None and not cred.suspended,
                   "not suspended" if cred and not cred.suspended else "suspended or no status entry"),
        ]
        if sd.kb is not None or nonce is not None or audience is not None:
            bound, why = self._holder_binding(sd, holder, nonce, audience)
            checks.append(_check("holder_binding", bound, why))

        report["claims"] = {"id": holder, **claims}
        report["checks"] = checks
        report["valid"] = all(c["passed"] for c in checks)
        return report

    def suspend(self, credential_id: str) -> dict:
        cred = self._own(credential_id)
        cred.suspended = True
        return cred.status()

    def reinstate(self, credential_id: str) -> dict:
        cred = self._own(credential_id)
        if cred.revoked:
            raise SethuError(409, "CONFLICT", "a revoked credential cannot be reinstated")
        cred.suspended = False
        return cred.status()

    def revoke(self, credential_id: str) -> dict:
        cred = self._own(credential_id)
        cred.revoked = True
        return cred.status()

    # --- internals -------------------------------------------------------------

    def _own(self, credential_id: str) -> _Credential:
        cred = self._credentials.get(credential_id)
        if cred is None:
            raise SethuError(404, "NOT_FOUND", "no credential issued by this team with that id")
        return cred

    def _holder_binding(self, sd: SdJwt, holder: str | None, nonce: str | None, audience: str | None) -> tuple[bool, str]:
        if sd.kb is None:
            return False, "no key binding JWT"
        try:
            _h, kb, signing_input, signature = read_jws(sd.kb)
        except (ValueError, TypeError):
            return False, "malformed key binding JWT"
        if holder not in self._dids or not hmac.compare_digest(signature, self._sign(holder, signing_input)):
            return False, "key binding not signed by the holder"
        if kb.get("sd_hash") != digest(sd.body):
            return False, "key binding does not cover these disclosures"
        if nonce is not None and kb.get("nonce") != nonce:
            return False, "nonce does not match"
        if audience is not None and kb.get("aud") != audience:
            return False, "audience does not match"
        return True, "bound to the holder, nonce and audience"

    def _next(self) -> int:
        self._counter += 1
        return self._counter

    def _salt(self, n: int, claim: str) -> str:
        return b64e(hashlib.sha256(f"{self._seed}|salt|{n}|{claim}".encode()).digest()[:16])

    def _sign(self, did: str, signing_input: str) -> str:
        key = hashlib.sha256(f"{self._seed}|key|{did}".encode()).digest()
        return b64e(hmac.new(key, signing_input.encode("ascii"), hashlib.sha256).digest())

    def _jwt(self, header: dict, payload: dict, signer_did: str) -> str:
        signing_input = f"{to_json_b64(header)}.{to_json_b64(payload)}"
        return f"{signing_input}.{self._sign(signer_did, signing_input)}"

    @staticmethod
    def _list_id(issuer_did: str, schema_id: str, purpose: str) -> str:
        return "sl-" + hashlib.sha256(f"{issuer_did}|{schema_id}|{purpose}".encode()).hexdigest()[:32]


def avita_mock(clock: Callable[[], datetime] = utc_now) -> MockSethu:
    """The mock as Avita's Sethu account should look once the organisers approve everything."""
    sethu = MockSethu(clock=clock)
    for did in (ids.POLICE_DID, ids.ROGUE_DID, *ids.WORKER_DIDS.values()):
        sethu.add_did(did)
    for schema_id, definition in schemas.SCHEMAS.items():
        sethu.add_schema(schema_id, definition)
    sethu.approve_issuer(ids.POLICE_DID, schemas.V1_ID)
    sethu.approve_issuer(ids.POLICE_DID, schemas.V2_ID)
    sethu.approve_issuer(ids.ROGUE_DID, schemas.V1_ID)  # on chain; Avita's allow-list is what rejects it
    return sethu
