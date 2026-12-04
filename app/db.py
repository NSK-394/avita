"""SQLite setup. One short-lived connection per operation; no ORM."""
from __future__ import annotations

import os
import sqlite3
from collections.abc import Iterator
from contextlib import closing, contextmanager
from pathlib import Path

SCHEMA_VERSION = 3

# App database: the only place personal data lives (never sent to Sethu).
SCHEMA = """
CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workers (
    worker_ref   TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    role_scope   TEXT NOT NULL,
    age_18_plus  INTEGER NOT NULL,
    photo_sha256 TEXT NOT NULL,
    did          TEXT NOT NULL
);
-- The worker's wallet: credentials as Sethu issued them, with every disclosure.
CREATE TABLE IF NOT EXISTS credentials (
    credential_id TEXT PRIMARY KEY,
    worker_ref    TEXT NOT NULL REFERENCES workers(worker_ref),
    issuer_did    TEXT NOT NULL,
    schema_id     TEXT NOT NULL,
    token         TEXT NOT NULL,
    valid_until   TEXT NOT NULL,
    issued_at     TEXT NOT NULL,
    revoked       INTEGER NOT NULL DEFAULT 0,
    suspended     INTEGER NOT NULL DEFAULT 0,
    current       INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS cases (
    case_id    TEXT PRIMARY KEY,
    worker_ref TEXT NOT NULL REFERENCES workers(worker_ref),
    event      TEXT NOT NULL,
    reference  TEXT NOT NULL,
    effect     TEXT NOT NULL,
    state      TEXT NOT NULL,
    decided_at TEXT
);
-- Nonces a school handed out; each verifies once.
CREATE TABLE IF NOT EXISTS challenges (
    nonce      TEXT PRIMARY KEY,
    audience   TEXT NOT NULL,
    created_at TEXT NOT NULL,
    used_at    TEXT
);
-- What a school keeps after a successful check; the nightly job re-verifies it.
CREATE TABLE IF NOT EXISTS school_records (
    audience     TEXT NOT NULL,
    worker_ref   TEXT NOT NULL,
    presentation TEXT NOT NULL,
    nonce        TEXT NOT NULL,
    disclosed    TEXT NOT NULL,
    verified_at  TEXT NOT NULL,
    PRIMARY KEY (audience, worker_ref)
);
CREATE TABLE IF NOT EXISTS verifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    at         TEXT NOT NULL,
    kind       TEXT NOT NULL,
    audience   TEXT NOT NULL,
    worker_ref TEXT,
    result     TEXT NOT NULL,
    reasons    TEXT NOT NULL,
    disclosed  TEXT NOT NULL
);
-- A school's request to see a worker's clearance. App-level only: Sethu has no verifier-initiated
-- request API, so the school's single-use challenge (nonce + audience) is the request token.
-- `nonce` and `presentation` never leave the server; the API shows only status and the result.
CREATE TABLE IF NOT EXISTS verification_requests (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    school_id        TEXT NOT NULL,
    audience         TEXT NOT NULL,
    worker_ref       TEXT NOT NULL REFERENCES workers(worker_ref),
    requested_claims TEXT NOT NULL,
    nonce            TEXT NOT NULL,
    status           TEXT NOT NULL,
    disclose         TEXT,
    presentation     TEXT,
    result           TEXT,
    disclosed        TEXT,
    valid_until      TEXT,
    created_at       TEXT NOT NULL,
    decided_at       TEXT,
    verified_at      TEXT
);
-- Revoked clearances lifted by a (synthetic) police clearance certificate. Credential history:
-- /reset keeps it. The PCC reference lives here only, never on Sethu.
CREATE TABLE IF NOT EXISTS pcc_reissues (
    id                    INTEGER PRIMARY KEY AUTOINCREMENT,
    worker_ref            TEXT NOT NULL REFERENCES workers(worker_ref),
    pcc_reference         TEXT NOT NULL,
    covers_credential_ids TEXT NOT NULL,
    new_credential_id     TEXT NOT NULL,
    issued_at             TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sethu_calls (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    at          TEXT NOT NULL,
    mode        TEXT NOT NULL,
    op          TEXT NOT NULL,
    method      TEXT NOT NULL,
    path        TEXT NOT NULL,
    http_status INTEGER NOT NULL,
    ok          INTEGER NOT NULL,
    error_code  TEXT,
    summary     TEXT,
    ref         TEXT,
    duration_ms INTEGER NOT NULL
);
"""

DbPath = str | os.PathLike[str]


def connect(path: DbPath) -> sqlite3.Connection:
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def transaction(path: DbPath) -> Iterator[sqlite3.Connection]:
    """Commit on success, roll back on error, always close."""
    with closing(connect(path)) as conn, conn:
        yield conn


def init_db(path: DbPath) -> None:
    with transaction(path) as conn:
        conn.executescript(SCHEMA)
        conn.execute(
            "INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)",
            (str(SCHEMA_VERSION),),
        )


class DbModeError(RuntimeError):
    """The database belongs to the other SETHU_MODE."""


def claim_mode(path: DbPath, mode: str) -> None:
    """Tie the database to one SETHU_MODE on first use; refuse the other mode after that."""
    with transaction(path) as conn:
        row = conn.execute("SELECT value FROM meta WHERE key = 'sethu_mode'").fetchone()
        if row is None:
            conn.execute("INSERT INTO meta (key, value) VALUES ('sethu_mode', ?)", (mode,))
        elif row["value"] != mode:
            raise DbModeError(
                f"{path} holds {row['value']} data; SETHU_MODE={mode} needs its own AVITA_DB_PATH")


def ping(path: DbPath) -> bool:
    """True if the database file exists and answers. Never creates a file."""
    uri = Path(path).resolve().as_uri() + "?mode=rw"
    try:
        with closing(sqlite3.connect(uri, uri=True)) as conn:
            conn.execute("SELECT 1").fetchone()
        return True
    except sqlite3.Error:
        return False
