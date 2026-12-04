"""Synthetic demo data, used until P4's data/ files arrive (Phase 8 loads those).

All SIMULATED: no real people, FIRs or photos. Display names stay in the app
database; Sethu only ever sees DIDs and the schema's claims.
"""
from __future__ import annotations

import hashlib

from app.chain.ids import WORKER_DIDS
from app.db import DbPath, transaction


def _photo_hash(worker_ref: str) -> str:
    """Stand-in for SHA-256 of the worker's verification photo (synthetic avatar)."""
    return hashlib.sha256(f"avita-synthetic-photo|{worker_ref}".encode()).hexdigest()


# worker_ref, display name (synthetic), role_scope, age_18_plus
WORKERS = (
    ("W-01", "Test Driver 01", "school_transport", True),
    ("W-02", "Test Teacher 02", "school_staff", True),
    ("W-03", "Test Staff 03", "school_staff", True),
)

# Case event -> effect on the clearance (README: case rules).
EFFECTS = {
    "fir": "flag",
    "chargesheet": "suspend",
    "cognizance": "suspend",
    "discharge": "reinstate",
    "acquittal": "reinstate",
    "conviction": "revoke",
}

# case_id, worker_ref, event, fictional reference
CASES = (
    ("C-101", "W-01", "fir", "SIM-FIR-0101/2026"),
    ("C-102", "W-01", "chargesheet", "SIM-CS-0102/2026"),
    ("C-103", "W-01", "acquittal", "SIM-JUDG-0103/2026"),
    ("C-104", "W-03", "conviction", "SIM-JUDG-0104/2026"),
)


def initial_state(effect: str) -> str:
    return "flag_only" if effect == "flag" else "pending_review"


def seed(db_path: DbPath) -> None:
    """Write the synthetic workers on every start (the seed is their source of truth), and the cases if empty.

    Upsert, not insert-if-empty: a database made by an older build kept W-03's placeholder DID
    (4 Dec), so every issue to W-03 failed until the row was refreshed.
    """
    with transaction(db_path) as conn:
        conn.executemany(
            "INSERT INTO workers (worker_ref, display_name, role_scope, age_18_plus, photo_sha256, did)"
            " VALUES (?, ?, ?, ?, ?, ?)"
            " ON CONFLICT(worker_ref) DO UPDATE SET display_name = excluded.display_name,"
            " role_scope = excluded.role_scope, age_18_plus = excluded.age_18_plus,"
            " photo_sha256 = excluded.photo_sha256, did = excluded.did",
            [(ref, label, scope, int(adult), _photo_hash(ref), WORKER_DIDS[ref]) for ref, label, scope, adult in WORKERS],
        )
        if conn.execute("SELECT COUNT(*) FROM cases").fetchone()[0] == 0:
            reseed_cases(conn)


def reseed_cases(conn) -> None:
    conn.execute("DELETE FROM cases")
    conn.executemany(
        "INSERT INTO cases (case_id, worker_ref, event, reference, effect, state) VALUES (?, ?, ?, ?, ?, ?)",
        [(cid, ref, event, reference, EFFECTS[event], initial_state(EFFECTS[event])) for cid, ref, event, reference in CASES],
    )
