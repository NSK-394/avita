"""The two schemas as registered on Sethu on 3 Dec 2026 (docs/sethu-ids.md).

Single source of truth for claim names: the mock validates against these, and
LoggedSethu refuses to send any claim not listed here (no PII to Sethu).
Changing this file does not change Sethu: a registered schema is permanent.
"""
from __future__ import annotations

V1_ID = "avita-clearance-v1"
V2_ID = "avita-clearance-v2"
CREDENTIAL_TYPE = "ChildSafetyClearance"

_V1_PROPERTIES = {
    "cleared_child_facing": {"type": "boolean", "const": True},
    "role_scope": {"type": "string", "enum": ["school_staff", "school_transport"]},
    "age_18_plus": {"type": "boolean"},
    "photo_sha256": {"type": "string", "pattern": "^[0-9a-f]{64}$"},
}
_V2_PROPERTIES = {**_V1_PROPERTIES, "national_registry_checked": {"type": "boolean", "const": True}}
_DISCLOSABLE = ("role_scope", "age_18_plus", "photo_sha256")

SCHEMAS: dict[str, dict] = {
    V1_ID: {
        "credential_type": CREDENTIAL_TYPE,
        "properties": _V1_PROPERTIES,
        "required": tuple(_V1_PROPERTIES),
        "disclosable": _DISCLOSABLE,
    },
    V2_ID: {
        "credential_type": CREDENTIAL_TYPE,
        "properties": _V2_PROPERTIES,
        "required": tuple(_V2_PROPERTIES),
        "disclosable": _DISCLOSABLE,
    },
}

ALLOWED_CLAIMS = frozenset(c for s in SCHEMAS.values() for c in s["properties"])
DISCLOSABLE = frozenset(_DISCLOSABLE)
