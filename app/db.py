"""SQLite setup. One short-lived connection per operation; no ORM."""
from __future__ import annotations

import os
import sqlite3
from collections.abc import Iterator
from contextlib import closing, contextmanager
from pathlib import Path

SCHEMA_VERSION = 1

SCHEMA = """
CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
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
            "INSERT OR IGNORE INTO meta (key, value) VALUES ('schema_version', ?)",
            (str(SCHEMA_VERSION),),
        )


def ping(path: DbPath) -> bool:
    """True if the database file exists and answers. Never creates a file."""
    uri = Path(path).resolve().as_uri() + "?mode=rw"
    try:
        with closing(sqlite3.connect(uri, uri=True)) as conn:
            conn.execute("SELECT 1").fetchone()
        return True
    except sqlite3.Error:
        return False
