"""Consent requests (docs/api.md): the school asks, the worker decides what to show, the school checks.

Mock Sethu only. Refusals and attacks are in tests/attacks/test_request_attacks.py.
"""
import json

import pytest
from consent_helpers import (GREENFIELD, GREENFIELD_AUDIENCE, PCC, POLICE, RIVERSIDE, SHOW, ask, approve, check,
                             consent_flow, error, issue, make_client, nightly, pcc, rows, stored)

from app.chain.base import SethuError

REQUEST_KEYS = {"request_id", "school_id", "school_label", "audience", "worker_ref", "requested_claims", "status",
                "disclose", "result", "disclosed", "valid_until", "created_at", "decided_at", "verified_at"}
ALL_THREE = ["role_scope", "age_18_plus", "photo_sha256"]


# --- the request object ------------------------------------------------------------------


def test_a_new_request_is_pending_and_shows_neither_nonce_nor_presentation(client):
    req = ask(client, "W-01")
    assert set(req) == REQUEST_KEYS
    assert req["status"] == "pending" and req["request_id"] == 1
    assert req["school_id"] == GREENFIELD and req["school_label"] == "Greenfield Public School"
    assert req["audience"] == GREENFIELD_AUDIENCE and req["worker_ref"] == "W-01"
    assert req["requested_claims"] == ALL_THREE  # the default
    assert req["disclose"] is None and req["result"] is None and req["disclosed"] is None
    assert req["valid_until"] is None and req["decided_at"] is None and req["verified_at"] is None
    assert stored(client, 1)["nonce"] not in client.get("/requests?worker=W-01").text


def test_the_request_uses_the_same_single_use_challenge_as_post_challenges(client):
    ask(client, "W-01")
    nonce = stored(client, 1)["nonce"]
    challenge = rows(client, "SELECT * FROM challenges WHERE nonce = ?", (nonce,))[0]
    assert challenge["audience"] == GREENFIELD_AUDIENCE and challenge["used_at"] is None


def test_requested_claims_are_deduplicated_and_must_be_non_empty(client):
    req = ask(client, "W-01", claims=["photo_sha256", "photo_sha256", "role_scope"])
    assert req["requested_claims"] == ["photo_sha256", "role_scope"]
    error(client.post("/requests", json={"school_id": GREENFIELD, "worker_ref": "W-02", "requested_claims": []}),
          422, "VALIDATION_FAILED")


def test_an_always_shown_claim_cannot_be_requested(client):
    r = client.post("/requests", json={"school_id": GREENFIELD, "worker_ref": "W-01",
                                       "requested_claims": ["cleared_child_facing"]})
    error(r, 422, "VALIDATION_FAILED")


def test_unknown_school_or_worker_is_404(client):
    error(client.post("/requests", json={"school_id": "nowhere", "worker_ref": "W-01"}), 404, "SCHOOL_NOT_FOUND")
    error(client.post("/requests", json={"school_id": GREENFIELD, "worker_ref": "W-99"}), 404, "WORKER_NOT_FOUND")
    error(client.get("/requests?school=nowhere"), 404, "SCHOOL_NOT_FOUND")
    error(client.get("/requests?worker=W-99"), 404, "WORKER_NOT_FOUND")
    error(client.get("/wallet/W-99"), 404, "WORKER_NOT_FOUND")
    error(client.post("/requests/999/approve", json={"worker_ref": "W-01", "disclose": []}), 404, "REQUEST_NOT_FOUND")
    error(client.post("/requests/999/decline", json={"worker_ref": "W-01"}), 404, "REQUEST_NOT_FOUND")
    error(client.post("/requests/999/verify", json={"school_id": GREENFIELD}), 404, "REQUEST_NOT_FOUND")


def test_one_open_request_per_school_and_worker(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    error(client.post("/requests", json={"school_id": GREENFIELD, "worker_ref": "W-01"}), 409, "REQUEST_OPEN")  # pending
    assert ask(client, "W-01", RIVERSIDE)["school_id"] == RIVERSIDE  # another school may ask
    assert ask(client, "W-02")["worker_ref"] == "W-02"  # and the same school may ask about another worker
    assert approve(client, rid, "W-01").status_code == 200
    error(client.post("/requests", json={"school_id": GREENFIELD, "worker_ref": "W-01"}), 409, "REQUEST_OPEN")  # approved
    assert check(client, rid).status_code == 200
    assert ask(client, "W-01")["status"] == "pending"  # checked: the next one may be made


def test_a_declined_request_frees_the_school_to_ask_again(client):
    rid = ask(client, "W-01")["request_id"]
    d = client.post(f"/requests/{rid}/decline", json={"worker_ref": "W-01"})
    assert d.status_code == 200 and d.json()["status"] == "declined" and d.json()["decided_at"] is not None
    assert stored(client, rid)["presentation"] is None  # nothing was ever presented
    assert ask(client, "W-01")["request_id"] == rid + 1


# --- inbox and school list ----------------------------------------------------------------


def test_worker_inbox_lists_pending_first_then_newest_first(client):
    first = ask(client, "W-01")["request_id"]
    second = ask(client, "W-01", RIVERSIDE)["request_id"]
    client.post(f"/requests/{second}/decline", json={"worker_ref": "W-01"})
    third = ask(client, "W-01", RIVERSIDE)["request_id"]
    ask(client, "W-02")  # somebody else's: never in W-01's inbox
    inbox = client.get("/requests?worker=W-01").json()
    assert [r["request_id"] for r in inbox] == [third, first, second]
    assert [r["status"] for r in inbox] == ["pending", "pending", "declined"]


def test_school_list_is_newest_first_and_only_that_school(client):
    a = ask(client, "W-01")["request_id"]
    ask(client, "W-01", RIVERSIDE)
    b = ask(client, "W-02")["request_id"]
    listed = client.get(f"/requests?school={GREENFIELD}").json()
    assert [r["request_id"] for r in listed] == [b, a]
    assert {r["school_id"] for r in listed} == {GREENFIELD}
    assert all(set(r) == REQUEST_KEYS for r in listed)


@pytest.mark.parametrize("query", ["", "?worker=W-01&school=" + GREENFIELD])
def test_listing_needs_exactly_one_of_worker_or_school(client, query):
    err = error(client.get("/requests" + query), 422, "VALIDATION_FAILED")
    assert err["errors"] == ["query: give exactly one of worker or school"]


# --- approve and verify -------------------------------------------------------------------


def test_request_approve_verify_shows_only_what_the_worker_chose(client):
    credential = issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approved = approve(client, rid, "W-01", ["photo_sha256", "role_scope"]).json()
    assert approved["status"] == "approved" and approved["disclose"] == ["photo_sha256", "role_scope"]
    assert approved["decided_at"] is not None and approved["result"] is None and approved["disclosed"] is None
    assert "presentation" not in approved and "nonce" not in approved

    done = check(client, rid).json()
    assert set(done) == REQUEST_KEYS
    assert done["status"] == "verified" and done["result"] == "cleared" and done["verified_at"] is not None
    assert done["valid_until"] == credential["valid_until"]
    assert set(done["disclosed"]) == {"cleared_child_facing", "national_registry_checked", "role_scope", "photo_sha256"}
    assert "age_18_plus" not in done["disclosed"]  # asked for, not chosen, so not seen
    assert done["disclosed"]["role_scope"] == "school_transport"

    kept = client.get("/disclosed").json()
    assert [(d["audience"], d["worker_ref"], d["disclosed"]) for d in kept] == [
        (GREENFIELD_AUDIENCE, "W-01", done["disclosed"])]
    last = client.get("/workers").json()[0]["last_school_check"]
    assert (last["kind"], last["audience"], last["result"]) == ("onboarding", GREENFIELD_AUDIENCE, "cleared")


def test_a_claim_the_worker_did_not_choose_stays_hidden_but_the_always_shown_ones_do_not(client):
    issue(client, "W-02")
    rid = ask(client, "W-02")["request_id"]
    approve(client, rid, "W-02", ["photo_sha256"])  # hides role_scope and age_18_plus
    done = check(client, rid).json()
    assert done["result"] == "cleared"
    assert done["disclosed"]["cleared_child_facing"] is True  # always shown: cannot be hidden
    assert done["disclosed"]["national_registry_checked"] is True
    assert done["valid_until"] is not None
    assert "role_scope" not in done["disclosed"] and "age_18_plus" not in done["disclosed"]


def test_the_worker_may_share_all_three_when_asked(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approve(client, rid, "W-01", ALL_THREE)
    assert {"role_scope", "age_18_plus", "photo_sha256"} <= set(check(client, rid).json()["disclosed"])


def test_a_chain_failure_while_approving_leaves_the_request_pending(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    sethu = client.app.state.avita.sethu
    real = sethu.create_presentation

    def down(**kwargs):
        raise SethuError(503, "SETHU_UNREACHABLE", "no answer")

    sethu.create_presentation = down
    err = error(approve(client, rid, "W-01"), 503, "SETHU_UNREACHABLE")
    assert err["source"] == "sethu"
    sethu.create_presentation = real
    assert client.get("/requests?worker=W-01").json()[0]["status"] == "pending"
    assert stored(client, rid)["presentation"] is None
    assert approve(client, rid, "W-01").status_code == 200  # and the worker may try again


def test_the_school_sees_no_reason_when_a_check_fails(client):
    issue(client, "W-01")
    rid = ask(client, "W-01")["request_id"]
    approve(client, rid, "W-01", ["role_scope"])  # the school requires the photo
    done = check(client, rid).json()
    assert done["status"] == "rejected" and done["result"] == "not_cleared"
    assert done["disclosed"] == {} and done["valid_until"] is None and done["verified_at"] is not None
    assert set(done) == REQUEST_KEYS  # no reason field
    assert client.get("/disclosed").json() == []  # a failed check is never kept


# --- the wallet ---------------------------------------------------------------------------


def test_wallet_shows_the_current_credential_and_no_display_name(client):
    empty = client.get("/wallet/W-01").json()
    assert empty == {"worker_ref": "W-01", "role_scope": "school_transport", "credential": None}
    issued = issue(client, "W-01")
    wallet = client.get("/wallet/W-01").json()
    assert set(wallet) == {"worker_ref", "role_scope", "credential"} and wallet["credential"] == issued
    assert "Test Driver" not in json.dumps(wallet)
    client.post("/status/W-01/suspend")
    assert client.get("/wallet/W-01").json()["credential"]["status"] == "suspended"


# --- the nightly check follows the status (case rules) ------------------------------------


def test_suspension_blocks_a_new_approval_and_the_nightly_check_follows_the_case(client):
    issue(client, "W-01")
    consent_flow(client, "W-01")
    assert nightly(client) == {"W-01": "cleared"}
    client.post("/cases/C-102/approve")  # chargesheet: suspend
    assert nightly(client) == {"W-01": "not_cleared"}
    rid = ask(client, "W-01")["request_id"]
    error(approve(client, rid, "W-01"), 409, "SUSPENDED")
    assert client.get("/requests?worker=W-01").json()[0]["status"] == "pending"
    client.post("/cases/C-103/approve")  # acquittal: reinstate
    assert nightly(client) == {"W-01": "cleared"}
    assert approve(client, rid, "W-01").status_code == 200  # the same request now works


# --- issue after a PCC --------------------------------------------------------------------


def test_after_a_conviction_a_pcc_issues_a_new_credential_and_the_old_one_stays_revoked(client):
    old = issue(client, "W-03")["credential_id"]
    consent_flow(client, "W-03")
    client.post("/cases/C-104/approve")  # conviction: revoke
    assert nightly(client) == {"W-03": "not_cleared"}

    r = pcc(client)
    assert r.status_code == 201, r.text
    body = r.json()
    assert set(body) == {"worker_ref", "credential", "pcc_reference"} and body["pcc_reference"] == PCC
    new = body["credential"]
    assert new["credential_id"] != old and new["status"] == "active" and new["schema_id"] == "avita-clearance-v2"
    assert client.get("/wallet/W-03").json()["credential"] == new  # the new one is current
    assert client.get("/workers").json()[2]["credential"] == new

    inner = client.app.state.avita.sethu.inner  # the mock chain: the old credential was never reinstated
    assert inner._credentials[old].revoked is True and inner._credentials[new["credential_id"]].revoked is False
    assert nightly(client) == {"W-03": "not_cleared"}  # the school's kept presentation is of the old credential

    consent_flow(client, "W-03")  # a new request with the new credential
    assert nightly(client) == {"W-03": "cleared"}

    record = rows(client, "SELECT * FROM pcc_reissues")[0]
    assert (record["worker_ref"], record["pcc_reference"], record["new_credential_id"]) == ("W-03", PCC, new["credential_id"])
    assert json.loads(record["covers_credential_ids"]) == [old]


def test_normal_issue_works_again_after_a_pcc_but_not_after_a_new_revocation(client):
    issue(client, "W-03")
    client.post("/cases/C-104/approve")
    assert pcc(client).status_code == 201
    assert client.post("/credentials/issue", json={"worker_ref": "W-03"}).status_code == 201  # the PCC lifted the old one
    client.post("/reset")
    assert client.post("/credentials/issue", json={"worker_ref": "W-03"}).status_code == 201  # and a reset keeps it lifted
    client.post("/status/W-03/revoke")  # a new conviction: the new credential is not covered by any PCC
    client.post("/reset")
    error(client.post("/credentials/issue", json={"worker_ref": "W-03"}), 409, "CONVICTED")
    assert pcc(client, reference="SIM-PCC-W-03/2027").status_code == 201  # it needs its own PCC


def test_a_pcc_issue_may_ask_for_schema_v1(client):
    issue(client, "W-03")
    client.post("/status/W-03/revoke")
    assert pcc(client, schema_version="v1").json()["credential"]["schema_id"] == "avita-clearance-v1"


# --- reset and restart --------------------------------------------------------------------


def test_reset_clears_requests_but_keeps_the_pcc_history(client):
    issue(client, "W-03")
    consent_flow(client, "W-03")
    client.post("/status/W-03/revoke")
    pcc(client)
    ask(client, "W-02")
    body = client.post("/reset").json()
    assert "verification_requests" in body["cleared"]
    assert "pcc_reissues" in " ".join(body["kept"])
    assert client.get("/requests?worker=W-03").json() == [] and client.get("/requests?worker=W-02").json() == []
    assert len(rows(client, "SELECT * FROM pcc_reissues")) == 1
    assert client.get("/wallet/W-03").json()["credential"]["status"] == "active"


def test_a_mock_restart_starts_without_requests_or_pcc_history(tmp_path):
    with make_client(tmp_path) as c:
        issue(c, "W-03")
        consent_flow(c, "W-03")
        c.post("/status/W-03/revoke")
        pcc(c)
    with make_client(tmp_path) as c:
        assert c.get("/requests?worker=W-03").json() == []
        assert rows(c, "SELECT * FROM pcc_reissues") == []
        assert c.get("/wallet/W-03").json()["credential"] is None


# --- no personal data or PCC on the chain ---------------------------------------------------


def test_no_logged_chain_call_carries_the_pcc_reference_or_a_school_label(client):
    issue(client, "W-03")
    consent_flow(client, "W-03")
    client.post("/status/W-03/revoke")
    assert pcc(client).status_code == 201
    consent_flow(client, "W-03", RIVERSIDE)
    calls = client.get("/calls?limit=500").json()
    assert {c["op"] for c in calls} >= {"issue_credential", "create_presentation", "verify", "revoke"}
    blob = json.dumps(calls)
    for text in (PCC, "SIM-PCC", "Greenfield Public School", "Riverside School", "Test Staff 03"):
        assert text not in blob


# --- CORS ---------------------------------------------------------------------------------


def test_cors_preflight_allows_the_police_role_header_from_the_frontend_only(client):
    ask_for = {"Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "x-avita-role,content-type"}
    ok = client.options("/credentials/issue-after-pcc", headers={**ask_for, "Origin": "http://localhost:5173"})
    assert ok.status_code == 200 and "x-avita-role" in ok.headers["access-control-allow-headers"].lower()
    bad = client.options("/credentials/issue-after-pcc", headers={**ask_for, "Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in bad.headers
    assert POLICE == {"X-Avita-Role": "police"}  # the value the docs name
