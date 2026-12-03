"""Standard SD-JWT token handling (RFC 9901 layout), no crypto.

    <issuer-jws>~<disclosure>~<disclosure>~<kb-jwt or empty>

A disclosure is base64url(JSON [salt, claim, value]); the issuer's signed
payload lists base64url(SHA-256(disclosure)) in `_sd`. These helpers only read
and rebuild tokens: the mock signs with them, and the attack demos edit real
tokens with them.
"""
from __future__ import annotations

import base64
import hashlib
import json
from dataclasses import dataclass, field
from typing import Any


def b64e(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def b64d(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def to_json_b64(obj: Any) -> str:
    return b64e(json.dumps(obj, separators=(",", ":"), sort_keys=True).encode())


def from_json_b64(text: str) -> Any:
    return json.loads(b64d(text))


def digest(text: str) -> str:
    """base64url(SHA-256(text)): a disclosure's digest, or a presentation's sd_hash."""
    return b64e(hashlib.sha256(text.encode("ascii")).digest())


def make_disclosure(salt: str, claim: str, value: Any) -> str:
    return b64e(json.dumps([salt, claim, value], separators=(",", ":")).encode())


def read_disclosure(disclosure: str) -> tuple[str, str, Any]:
    item = from_json_b64(disclosure)
    if not (isinstance(item, list) and len(item) == 3 and isinstance(item[1], str)):
        raise ValueError("not an SD-JWT disclosure")
    return item[0], item[1], item[2]


@dataclass
class SdJwt:
    jws: str
    disclosures: list[str] = field(default_factory=list)
    kb: str | None = None  # key binding JWT, present only in a presentation

    @property
    def body(self) -> str:
        """Everything the key binding JWT's sd_hash covers."""
        return self.jws + "~" + "".join(d + "~" for d in self.disclosures)

    def __str__(self) -> str:
        return self.body + (self.kb or "")


def split(token: str) -> SdJwt:
    parts = token.split("~")
    if len(parts) < 2 or parts[0].count(".") != 2:
        raise ValueError("not an SD-JWT")
    return SdJwt(jws=parts[0], disclosures=[p for p in parts[1:-1] if p], kb=parts[-1] or None)


def read_jws(jws: str) -> tuple[dict, dict, str, str]:
    """(header, payload, signing input, signature) of a compact JWS; no verification."""
    parts = jws.split(".")
    if len(parts) != 3:
        raise ValueError("not a compact JWS")
    header, payload = from_json_b64(parts[0]), from_json_b64(parts[1])
    if not isinstance(header, dict) or not isinstance(payload, dict):
        raise ValueError("JWS header and payload must be JSON objects")
    return header, payload, f"{parts[0]}.{parts[1]}", parts[2]
