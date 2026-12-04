"""Helpers shared by the consent-request tests. Mock Sethu only, always a temp database."""
import json
import sqlite3
from contextlib import closing
from datetime import datetime, timezone

from fastapi.testclient import TestClient

from app.chain.ids import ROGUE_DID
from app.chain.schemas import V1_ID
from app.config import load_settings
from app.main import create_app
from app.service import Avita

T0 = datetime(2026, 12, 4, 10, 0, tzinfo=timezone.utc)
GREENFIELD = "greenfield-public-school"
RIVERSIDE = "riverside-school"
GREENFIELD_AUDIENCE = "school:greenfield-public-school"
SHOW = ["photo_sha256", "role_scope"]  # not age_18_plus
POLICE = {"X-Avita-Role": "police"}
PCC = "SIM-PCC-W-03/2026"


class Clock:
    def __init__(self, now=T0):
        self.now = now

    def __call__(self):
        return self.now


def make_client(tmp_path, clock=None, **env):
    settings = load_settings(environ={"AVITA_DB_PATH": str(tmp_path / "consent.db"), **env}, env_file=None)
    return TestClient(create_app(settings, clock=clock or Clock()))


def error(r, status, code):
    assert r.status_code == status, r.text
    body = r.json()
    assert set(body) == {"error"} and body["error"]["code"] == code
    return body["error"]


def issue(c, ref, version="v2"):
    r = c.post("/credentials/issue", json={"worker_ref": ref, "schema_version": version})
    assert r.status_code == 201, r.text
    return r.json()["credential"]


def ask(c, ref, school=GREENFIELD, claims=None):
    """The school creates a request. Returns the request object."""
    body = {"school_id": school, "worker_ref": ref}
    if claims is not None:
        body["requested_claims"] = claims
    r = c.post("/requests", json=body)
    assert r.status_code == 201, r.text
    return r.json()


def approve(c, rid, ref, disclose=SHOW):
    return c.post(f"/requests/{rid}/approve", json={"worker_ref": ref, "disclose": disclose})


def check(c, rid, school=GREENFIELD):
    return c.post(f"/requests/{rid}/verify", json={"school_id": school})


def consent_flow(c, ref, school=GREENFIELD, disclose=SHOW):
    """Request, approve, verify. Returns the request object after the school's check."""
    rid = ask(c, ref, school)["request_id"]
    r = approve(c, rid, ref, disclose)
    assert r.status_code == 200, r.text
    r = check(c, rid, school)
    assert r.status_code == 200, r.text
    return r.json()


def nightly(c):
    return {r["worker_ref"]: r["result"] for r in c.post("/nightly-check").json()["results"]}


def pcc(c, ref="W-03", reference=PCC, headers=POLICE, **extra):
    return c.post("/credentials/issue-after-pcc", json={"worker_ref": ref, "pcc_reference": reference, **extra},
                  headers=headers)


def rows(c, sql, args=()):
    """Read the app database directly (the API never shows the nonce or the presentation)."""
    with closing(sqlite3.connect(c.app.state.settings.db_path)) as conn:
        conn.row_factory = sqlite3.Row
        return conn.execute(sql, args).fetchall()


def stored(c, rid):
    return rows(c, "SELECT * FROM verification_requests WHERE id = ?", (rid,))[0]


def last_reasons(c):
    """Why the last check failed: kept in the audit trail only, never shown to a school."""
    return json.loads(rows(c, "SELECT reasons FROM verifications ORDER BY id DESC LIMIT 1")[0]["reasons"])


def give_rogue_credential(c, ref):
    """Make a credential from the rogue issuer (approved on the mock chain, not Avita's police) the worker's current one."""
    avita = c.app.state.avita
    worker = rows(c, "SELECT * FROM workers WHERE worker_ref = ?", (ref,))[0]
    valid_until = "2027-12-04T10:00:00Z"
    cred = avita.sethu.issue_credential(issuer_did=ROGUE_DID, schema_id=V1_ID, holder_did=worker["did"],
                                        claims=Avita._claims(worker, V1_ID), valid_until=valid_until)
    with closing(sqlite3.connect(c.app.state.settings.db_path)) as conn, conn:
        conn.execute("UPDATE credentials SET current = 0 WHERE worker_ref = ?", (ref,))
        conn.execute(
            "INSERT INTO credentials (credential_id, worker_ref, issuer_did, schema_id, token, valid_until, issued_at)"
            " VALUES (?, ?, ?, ?, ?, ?, ?)",
            (cred["credential_id"], ref, ROGUE_DID, V1_ID, cred["credential"], valid_until, "2026-12-04T10:00:00+00:00"))
    return cred["credential_id"]
