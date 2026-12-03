"""LoggedSethu: every call is logged without secrets, and non-schema claims never leave the app."""
import json
import sqlite3

import pytest

from app.chain.base import SethuError, UnavailableSethu
from app.chain.calllog import ClaimNotAllowed, LoggedSethu
from app.chain.ids import POLICE_DID, WORKER_DIDS
from app.chain.mock import avita_mock
from app.chain.schemas import V2_ID
from app.db import init_db

CLAIMS = {"cleared_child_facing": True, "role_scope": "school_staff", "age_18_plus": True,
          "photo_sha256": "b" * 64, "national_registry_checked": True}


@pytest.fixture
def db(tmp_path):
    path = tmp_path / "calls.db"
    init_db(path)
    return path


def rows(db):
    conn = sqlite3.connect(db)
    conn.row_factory = sqlite3.Row
    return [dict(r) for r in conn.execute("SELECT * FROM sethu_calls ORDER BY id")]


def issue(client, claims=CLAIMS):
    return client.issue_credential(issuer_did=POLICE_DID, schema_id=V2_ID, holder_did=WORKER_DIDS["W-01"],
                                   claims=dict(claims), valid_until="2099-01-01T00:00:00Z")


def test_successful_calls_are_logged_with_public_refs_only(db):
    client = LoggedSethu(avita_mock(), db)
    cred = issue(client)
    client.verify(cred["credential"])
    client.suspend(cred["credential_id"])
    logged = rows(db)
    assert [r["op"] for r in logged] == ["issue_credential", "verify", "suspend"]
    assert [r["http_status"] for r in logged] == [201, 200, 200]
    assert all(r["ok"] == 1 and r["mode"] == "mock" and r["ref"] == cred["credential_id"] for r in logged)
    assert logged[1]["summary"] == "valid"
    assert logged[2]["summary"] == "revoked=False suspended=True"
    dump = json.dumps(logged)
    assert cred["credential"] not in dump and "b" * 64 not in dump  # no tokens, no claim values


def test_failed_verify_summary_names_the_failed_checks(db):
    client = LoggedSethu(avita_mock(), db)
    client.verify(issue(client)["credential"], nonce="n-1")
    assert rows(db)[-1]["summary"] == "failed: holder_binding"


def test_sethu_errors_are_logged_then_raised(db):
    client = LoggedSethu(avita_mock(), db)
    with pytest.raises(SethuError):
        client.reinstate("urn:uuid:unknown")
    last = rows(db)[-1]
    assert (last["ok"], last["http_status"], last["error_code"]) == (0, 404, "NOT_FOUND")


@pytest.mark.parametrize("pii", ["name", "dob", "aadhaar", "phone", "email", "address", "roll_number", "worker_name"])
def test_claims_outside_the_schemas_are_refused_before_any_call(db, pii):
    client = LoggedSethu(avita_mock(), db)
    with pytest.raises(ClaimNotAllowed):
        issue(client, {**CLAIMS, pii: "x"})
    assert rows(db) == []  # nothing was sent, so nothing was logged


def test_live_mode_before_phase_7_answers_503_and_logs_it(db):
    client = LoggedSethu(UnavailableSethu(), db)
    with pytest.raises(SethuError) as exc:
        client.verify("anything")
    assert (exc.value.status, exc.value.code) == (503, "LIVE_CLIENT_NOT_BUILT")
    assert rows(db)[-1]["mode"] == "live"
