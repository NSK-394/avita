"""Public Sethu identifiers, created by P1 on 3 Dec 2026 (docs/sethu-ids.md). Not secrets."""
from __future__ import annotations

POLICE_DID = "did:sethu:3f6294007e834024eb45c340f8482b13"  # avita-police (SIMULATED police unit)
ROGUE_DID = "did:sethu:749ddd25e7a3fdc8b7ec3c6bc5deb766"  # avita-rogue-issuer (attack demo)

# worker_ref -> holder DID (labels avita-worker-01..03).
WORKER_DIDS = {
    "W-01": "did:sethu:d58bc470fb2e0e67f779177e24ebf702",
    "W-02": "did:sethu:3bf85e3c5f07d56fd765ffb698a46ca6",
    "W-03": "did:sethu:19e1406bf25448f21c2687c3b544548a",
}
