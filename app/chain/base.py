"""The one interface the app uses for Sethu (spec: openapi.yaml v0.1.0).

Return values are plain dicts shaped exactly like the spec's schemas
(Credential, Presentation, VerificationReport, CredentialStatus), so the mock
and the live client are interchangeable. Errors raise SethuError with the
spec's HTTP status and error code. Messages never carry claim values or keys.
"""
from __future__ import annotations

from typing import Any, Protocol

# VerificationReport.checks, in the order the spec lists them.
CHECK_ORDER = (
    "format",
    "signature",
    "issuer_did_active",
    "issuer_approved",
    "schema_match",
    "validity_period",
    "revocation_status",
    "suspension_status",
    "holder_binding",
)


class SethuError(Exception):
    """A Sethu error answer: `status` is the HTTP status, `code` the spec's error code."""

    def __init__(self, status: int, code: str, message: str = "") -> None:
        super().__init__(f"Sethu {status} {code}" + (f": {message}" if message else ""))
        self.status = status
        self.code = code
        self.message = message


class SethuClient(Protocol):
    mode: str

    def issue_credential(
        self, *, issuer_did: str, schema_id: str, holder_did: str, claims: dict[str, Any], valid_until: str
    ) -> dict: ...

    def create_presentation(
        self, *, credential_id: str, holder_did: str, disclose: list[str], nonce: str, audience: str
    ) -> dict: ...

    def verify(self, credential: str, *, nonce: str | None = None, audience: str | None = None) -> dict: ...

    def suspend(self, credential_id: str) -> dict: ...

    def reinstate(self, credential_id: str) -> dict: ...

    def revoke(self, credential_id: str) -> dict: ...


class UnavailableSethu:
    """SETHU_MODE=live before Phase 7: every call answers 503 and nothing is sent."""

    mode = "live"

    def _refuse(self, *_args: Any, **_kwargs: Any) -> dict:
        raise SethuError(503, "LIVE_CLIENT_NOT_BUILT", "the live Sethu client arrives in Phase 7")

    issue_credential = create_presentation = verify = suspend = reinstate = revoke = _refuse
