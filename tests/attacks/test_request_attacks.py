"""Attacks and refusals on consent requests. Every test asserts REJECTION, and a school only ever sees
"not_cleared": the reasons live in the audit trail (the `verifications` table), never in an API answer.
"""
import sqlite3
from contextlib import closing
from datetime import timedelta

import pytest
from consent_helpers import (GREENFIELD, POLICE, RIVERSIDE, SHOW, T0, Clock, ask, approve, check, consent_flow, error,
                             give_rogue_credential, issue, last_reasons, make_client, nightly, pcc, rows, stored)

from app.service import ALWAYS_SHOWN

EVIL = {"Origin": "https://evil.example"}
BAD_PCC = ["SIM-PCC-/2026", "PCC-W-03/2026", "SIM-PCC-W-03/26", "SIM-PCC-W 03/2026", "SIM-PCC-W-03/2026/1",
           "SIM-PCC-W-03/2026\n", "sim-pcc-w-03/2026", "SIM-PCC-" + "A" * 33 + "/2026", "1234 5678 9012"]


def count(c, table):
    return rows(c, f"SELECT COUNT(*) AS n FROM {table}")[0]["n"]


def still_pending(c, rid):
    row = stored(c, rid)
    assert row["status"] == "pending" and row["presentation"] is None and row["decided_at"] is None


# --- what the worker may choose --------------------------------------------------------------


@pytest.mark.parametrize("claim", ALWAYS_SHOWN)
def test_an_always_shown_claim_cannot_be_chosen_or_hidden(client, claim):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    err = error(approve(client, rid, "W-01", [claim]), 422, "VALIDATION_FAILED")
    assert "always shown" in err["errors"][0]
    still_pending(client, rid)


def test_a_claim_outside_the_request_or_outside_the_allowed_three_is_refused(client):
    issue(client, "W-01")
    rid = ask(client, "W-01", claims=["role_scope", "photo_sha256"])["request_id"]
    error(approve(client, rid, "W-01", ["age_18_plus"]), 422, "VALIDATION_FAILED")  # real, but not asked for
    error(approve(client, rid, "W-01", ["role_scope", "age_18_plus"]), 422, "VALIDATION_FAILED")
    for outside in ("display_name", "aadhaar", "photo"):
        error(approve(client, rid, "W-01", [outside]), 422, "VALIDATION_FAILED")
    long = "x" * 600
    r = approve(client, rid, "W-01", [long])
    error(r, 422, "VALIDATION_FAILED")
    assert long not in r.text  # an error never echoes what was sent
    still_pending(client, rid)


# --- who may decide, who may check -------------------------------------------------------------


def test_only_the_worker_the_request_is_about_can_decide_it(client):
    issue(client, "W-01")
    issue(client, "W-02")
    rid = ask(client, "W-01")["request_id"]
    error(approve(client, rid, "W-02"), 403, "NOT_REQUEST_WORKER")
    error(client.post(f"/requests/{rid}/decline", json={"worker_ref": "W-02"}), 403, "NOT_REQUEST_WORKER")
    still_pending(client, rid)
    assert count(client, "school_records") == 0


def test_only_the_school_that_asked_can_check(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approve(client, rid, "W-01")
    error(check(client, rid, RIVERSIDE), 403, "NOT_REQUEST_SCHOOL")
    error(check(client, rid, "nowhere"), 403, "NOT_REQUEST_SCHOOL")
    assert stored(client, rid)["status"] == "approved"  # untouched: the real school can still check
    assert stored(client, rid)["verified_at"] is None and count(client, "verifications") == 0
    assert client.get(f"/requests?school={RIVERSIDE}").json() == []
    assert check(client, rid).json()["result"] == "cleared"


def test_a_request_is_decided_once(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approve(client, rid, "W-01")
    error(approve(client, rid, "W-01"), 409, "REQUEST_NOT_PENDING")
    error(client.post(f"/requests/{rid}/decline", json={"worker_ref": "W-01"}), 409, "REQUEST_NOT_PENDING")
    assert stored(client, rid)["status"] == "approved"


@pytest.mark.parametrize("decline_first", [False, True])
def test_a_request_the_worker_has_not_approved_cannot_be_checked(client, decline_first):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    if decline_first:
        client.post(f"/requests/{rid}/decline", json={"worker_ref": "W-01"})
    error(check(client, rid), 409, "REQUEST_NOT_APPROVED")
    assert count(client, "verifications") == 0 and count(client, "school_records") == 0
    assert rows(client, "SELECT used_at FROM challenges")[0]["used_at"] is None  # the nonce was not spent


# --- single-use nonce --------------------------------------------------------------------------


def test_the_same_request_cannot_be_checked_twice(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approve(client, rid, "W-01")
    assert check(client, rid).json()["status"] == "verified"
    error(check(client, rid), 409, "REQUEST_NOT_APPROVED")
    assert stored(client, rid)["status"] == "verified" and count(client, "verifications") == 1


def test_replaying_a_requests_presentation_through_the_plain_verify_is_not_cleared(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approve(client, rid, "W-01")
    assert check(client, rid).json()["result"] == "cleared"
    row = stored(client, rid)
    replay = client.post("/verify", json={"presentation": row["presentation"], "audience": row["audience"],
                                          "nonce": row["nonce"], "worker_ref": "W-01"}).json()
    assert replay["result"] == "not_cleared" and replay["disclosed"] == {} and replay["valid_until"] is None
    assert last_reasons(client) == ["avita:challenge_reused"]


def test_a_rejected_request_cannot_be_checked_again_either(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approve(client, rid, "W-01", ["role_scope"])
    assert check(client, rid).json()["status"] == "rejected"
    error(check(client, rid), 409, "REQUEST_NOT_APPROVED")


def test_no_api_answer_ever_shows_the_nonce_or_the_presentation(client):
    issue(client, "W-01")
    answers = []
    rid = ask(client, "W-01")["request_id"]
    answers += [client.get("/requests?worker=W-01"), client.get(f"/requests?school={GREENFIELD}")]
    answers.append(approve(client, rid, "W-01"))
    answers.append(check(client, rid))
    answers += [client.get("/requests?worker=W-01"), client.get(f"/requests?school={GREENFIELD}"),
                client.get("/wallet/W-01"), client.get("/disclosed"), client.post("/nightly-check")]
    secrets = (stored(client, rid)["nonce"], stored(client, rid)["presentation"])
    assert all(secrets) and all(a.status_code in (200, 201) for a in answers)
    for answer in answers:
        assert not any(s in answer.text for s in secrets)


# --- the credential must be usable --------------------------------------------------------------


def test_approving_without_a_credential_is_refused(client):
    rid = ask(client, "W-02")["request_id"]
    error(approve(client, rid, "W-02"), 409, "NO_CREDENTIAL")
    still_pending(client, rid)


def test_approving_with_a_suspended_credential_is_refused(client):
    issue(client, "W-01")
    client.post("/status/W-01/suspend")
    rid = ask(client, "W-01")["request_id"]
    error(approve(client, rid, "W-01"), 409, "SUSPENDED")
    still_pending(client, rid)


def test_approving_with_a_revoked_credential_is_refused(client):
    issue(client, "W-01")
    client.post("/status/W-01/revoke")
    rid = ask(client, "W-01")["request_id"]
    error(approve(client, rid, "W-01"), 409, "REVOKED")
    still_pending(client, rid)


def test_approving_with_an_expired_credential_is_refused(tmp_path):
    clock = Clock()
    with make_client(tmp_path, clock) as c:
        issue(c, "W-01")
        rid = ask(c, "W-01")["request_id"]
        clock.now = T0 + timedelta(days=366)
        error(approve(c, rid, "W-01"), 409, "EXPIRED")
        still_pending(c, rid)


# --- the school's checks still apply on this path -------------------------------------------------


def test_a_worker_who_hides_the_photo_is_not_cleared(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approve(client, rid, "W-01", ["role_scope", "age_18_plus"])
    done = check(client, rid).json()
    assert done["status"] == "rejected" and done["result"] == "not_cleared" and done["disclosed"] == {}
    assert last_reasons(client) == ["avita:photo_not_disclosed"]


def test_schema_v1_is_refused_after_the_cutoff_through_a_request(tmp_path):
    with make_client(tmp_path, AVITA_V1_CUTOFF="2026-12-04T09:00:00+00:00") as c:
        issue(c, "W-01", "v1")
        done = consent_flow(c, "W-01")
        assert done["status"] == "rejected" and done["result"] == "not_cleared" and done["disclosed"] == {}
        assert last_reasons(c) == ["avita:schema_v1_after_cutoff"]
        assert c.get("/disclosed").json() == []


def test_an_impostors_presentation_inside_a_request_is_not_cleared(client):
    issue(client, "W-01")
    issue(client, "W-03")
    rid = ask(client, "W-03")["request_id"]
    approve(client, rid, "W-03")
    row = stored(client, rid)
    # W-03 turns up with colleague W-01's clearance, made for this request's nonce and audience.
    fake = client.app.state.avita.present("W-03", row["audience"], SHOW, row["nonce"], credential_of="W-01")
    with closing(sqlite3.connect(client.app.state.settings.db_path)) as conn, conn:
        conn.execute("UPDATE verification_requests SET presentation = ? WHERE id = ?", (fake["presentation"], rid))
    done = check(client, rid).json()
    assert done["status"] == "rejected" and done["result"] == "not_cleared" and done["disclosed"] == {}
    assert {"avita:holder_mismatch", "avita:photo_mismatch"} <= set(last_reasons(client))
    assert client.get("/disclosed").json() == []


def test_a_clearance_from_an_unapproved_issuer_is_not_cleared_through_a_request(client):
    give_rogue_credential(client, "W-02")  # approved on the mock chain, but not Avita's police unit
    done = consent_flow(client, "W-02")
    assert done["status"] == "rejected" and done["result"] == "not_cleared" and done["disclosed"] == {}
    assert last_reasons(client) == ["avita:issuer_not_trusted"]  # Sethu said valid; Avita's allow-list refused
    assert client.get("/disclosed").json() == []


# --- a conviction stays ------------------------------------------------------------------------------


def test_a_conviction_cannot_be_undone_by_reinstating_issuing_or_resetting(client):
    issue(client, "W-03")
    consent_flow(client, "W-03")
    client.post("/cases/C-104/approve")  # conviction: revoke
    assert nightly(client) == {"W-03": "not_cleared"}

    school_view = (client.get(f"/requests?school={GREENFIELD}").text + client.post("/nightly-check").text).lower()
    assert not any(word in school_view for word in ("revok", "suspend", "convict", "c-104"))

    err = error(client.post("/status/W-03/reinstate"), 409, "CONFLICT")
    assert err["source"] == "sethu"
    error(client.post("/credentials/issue", json={"worker_ref": "W-03"}), 409, "CONVICTED")
    client.post("/reset")  # "release changes nothing"
    error(client.post("/credentials/issue", json={"worker_ref": "W-03"}), 409, "CONVICTED")
    rid = ask(client, "W-03")["request_id"]
    error(approve(client, rid, "W-03"), 409, "REVOKED")
    still_pending(client, rid)


# --- issue after a PCC: who, when, with what ------------------------------------------------------------


@pytest.mark.parametrize("headers", [{}, {"X-Avita-Role": "school"}, {"X-Avita-Role": "worker"}, {"X-Avita-Role": ""},
                                     {"X-Avita-Role": "not-police"}])
def test_a_pcc_issue_needs_the_police_role_header(client, headers):
    issue(client, "W-03")
    client.post("/status/W-03/revoke")
    error(pcc(client, headers=headers), 403, "NOT_POLICE")
    error(client.post("/credentials/issue-after-pcc", json={"nonsense": 1}, headers=headers), 403, "NOT_POLICE")  # first
    garbled = client.post("/credentials/issue-after-pcc", content=b"{not json",
                          headers={"Content-Type": "application/json", **headers})
    error(garbled, 403, "NOT_POLICE")  # even before the body is read
    assert count(client, "credentials") == 1 and count(client, "pcc_reissues") == 0


def test_a_pcc_does_not_lift_anything_that_is_not_revoked(client):
    issue(client, "W-02")  # active
    error(pcc(client, "W-02"), 409, "NOT_REVOKED")
    error(pcc(client, "W-03"), 409, "NOT_REVOKED")  # never issued
    issue(client, "W-01")
    client.post("/cases/C-102/approve")  # suspended, not revoked
    error(pcc(client, "W-01"), 409, "NOT_REVOKED")
    assert client.get("/wallet/W-01").json()["credential"]["status"] == "suspended"
    assert count(client, "credentials") == 2 and count(client, "pcc_reissues") == 0


def test_one_revocation_is_lifted_by_one_pcc_only(client):
    issue(client, "W-03")
    client.post("/status/W-03/revoke")
    assert pcc(client).status_code == 201
    error(pcc(client), 409, "NOT_REVOKED")
    error(pcc(client, reference="SIM-PCC-W-03/2027"), 409, "NOT_REVOKED")
    assert count(client, "credentials") == 2 and count(client, "pcc_reissues") == 1


@pytest.mark.parametrize("reference", BAD_PCC)
def test_a_pcc_reference_that_is_not_in_the_synthetic_format_is_refused(client, reference):
    issue(client, "W-03")
    client.post("/status/W-03/revoke")
    r = pcc(client, reference=reference)
    error(r, 422, "VALIDATION_FAILED")
    assert reference.strip() not in r.text  # never echoed
    assert count(client, "credentials") == 1 and count(client, "pcc_reissues") == 0


def test_a_pcc_issue_for_an_unknown_worker_or_schema_is_refused(client):
    error(pcc(client, "W-99"), 404, "WORKER_NOT_FOUND")
    error(pcc(client, schema_version="v9"), 422, "VALIDATION_FAILED")


# --- a page on another origin cannot drive any of it ---------------------------------------------------------


def test_posts_from_a_foreign_page_are_refused_on_every_new_endpoint(client):
    issue(client, "W-03")
    client.post("/status/W-03/revoke")
    rid = ask(client, "W-01")["request_id"]
    attempts = [
        ("/requests", {"school_id": GREENFIELD, "worker_ref": "W-02"}, {}),
        (f"/requests/{rid}/approve", {"worker_ref": "W-01", "disclose": SHOW}, {}),
        (f"/requests/{rid}/decline", {"worker_ref": "W-01"}, {}),
        (f"/requests/{rid}/verify", {"school_id": GREENFIELD}, {}),
        ("/credentials/issue-after-pcc", {"worker_ref": "W-03", "pcc_reference": "SIM-PCC-W-03/2026"}, POLICE),
    ]
    for path, body, extra in attempts:
        error(client.post(path, json=body, headers={**EVIL, **extra}), 403, "ORIGIN_NOT_ALLOWED")
    assert count(client, "verification_requests") == 1 and stored(client, rid)["status"] == "pending"
    assert count(client, "credentials") == 1 and count(client, "pcc_reissues") == 0
    ok = client.post("/requests", json={"school_id": GREENFIELD, "worker_ref": "W-02"},
                     headers={"Origin": "http://localhost:5173"})
    assert ok.status_code == 201  # the frontend's own origin is not blocked
