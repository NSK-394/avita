"""Token edits for the attack demos. They work on any standard SD-JWT
presentation (mock or live) and need no keys: that is what an attacker has.
"""
from __future__ import annotations

import secrets
from typing import Any

from app.chain.sdjwt import SdJwt, b64e, make_disclosure, read_disclosure, read_jws, split, to_json_b64


def tamper_disclosure(presentation: str, claim: str, new_value: Any) -> str:
    """Rewrite one disclosed claim's value, keeping its salt and everything else."""
    sd = split(presentation)
    edited = []
    for disclosure in sd.disclosures:
        salt, name_of_claim, _value = read_disclosure(disclosure)
        edited.append(make_disclosure(salt, name_of_claim, new_value) if name_of_claim == claim else disclosure)
    if edited == sd.disclosures:
        raise ValueError(f"{claim} is not disclosed in this presentation")
    return str(SdJwt(sd.jws, edited, sd.kb))


def forge_signature(presentation: str, **payload_changes: Any) -> str:
    """Change the issuer-signed payload and sign it with a random key (not the issuer's)."""
    sd = split(presentation)
    header, payload, _signing_input, _signature = read_jws(sd.jws)
    payload.update(payload_changes)
    signing_input = f"{to_json_b64(header)}.{to_json_b64(payload)}"
    return str(SdJwt(f"{signing_input}.{b64e(secrets.token_bytes(64))}", sd.disclosures, sd.kb))
