"""The synthetic seed is the source of truth for demo workers, even in a database made by an older build."""
import sqlite3

from app.chain.ids import WORKER_DIDS
from app.db import init_db
from app.seed import seed


def _workers(db) -> dict:
    with sqlite3.connect(db) as conn:
        return {r[0]: r[1:] for r in conn.execute("SELECT worker_ref, did, role_scope FROM workers")}


def test_seed_refreshes_a_worker_row_left_by_an_older_build(tmp_path):
    # 4 Dec: an avita-mock.db from 3 Dec still held W-03's placeholder DID, so every issue to W-03
    # answered 400 VALIDATION_FAILED. A restart must pick up the seed's current values.
    db = tmp_path / "old.db"
    init_db(db)
    with sqlite3.connect(db) as conn:
        conn.execute("INSERT INTO workers VALUES ('W-03', 'Test Staff 03', 'school_staff', 1, 'x', 'did:sethu:pending-worker-03')")

    seed(db)

    workers = _workers(db)
    assert workers["W-03"][0] == WORKER_DIDS["W-03"]
    assert set(workers) == {"W-01", "W-02", "W-03"}


def test_seed_is_idempotent(tmp_path):
    db = tmp_path / "a.db"
    init_db(db)
    seed(db)
    first = _workers(db)
    seed(db)
    assert _workers(db) == first
