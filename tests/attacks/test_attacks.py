"""The five demo attacks. Every one must end REJECTED, and the school sees only "not_cleared"."""
import pytest

from app.chain.ids import ROGUE_DID
from app.chain.schemas import V1_ID


@pytest.fixture
def ready(client):
    for ref in ("W-01", "W-02"):
        assert client.post("/credentials/issue", json={"worker_ref": ref}).status_code == 201
    return client


def attack(client, name):
    r = client.post(f"/attacks/{name}")
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["rejected"] is True
    assert body["school_view"] == "not_cleared"
    return body


def test_edited_claim_is_rejected_by_sethu_signature(ready):
    body = attack(ready, "edited-claim")
    assert body["rejected_by"] == ["sethu"] and "sethu:signature" in body["reasons"]


def test_replay_at_a_second_school_is_rejected_by_holder_binding(ready):
    body = attack(ready, "replay")
    assert body["reasons"] == ["sethu:holder_binding"]


def test_impostor_with_a_colleagues_credential_is_rejected_by_avita(ready):
    body = attack(ready, "impostor")
    assert body["rejected_by"] == ["avita"]  # Sethu cannot tell our workers apart: the platform holds every key
    assert {"avita:holder_mismatch", "avita:photo_mismatch"} <= set(body["reasons"])


def test_issuer_approved_on_chain_but_not_police_is_rejected_by_avita(ready):
    body = attack(ready, "unapproved-issuer")
    assert body["stage"] == "verification"
    assert body["reasons"] == ["avita:issuer_not_trusted"]


def test_issuer_the_chain_never_approved_is_refused_at_issuance(ready):
    ready.app.state.avita.sethu.inner._approved.discard((ROGUE_DID, V1_ID))
    body = attack(ready, "unapproved-issuer")
    assert body["stage"] == "issuance" and body["reasons"] == ["sethu:ISSUER_NOT_APPROVED"]


def test_forged_signature_is_rejected_by_sethu(ready):
    body = attack(ready, "forged")
    assert body["rejected_by"] == ["sethu"] and "sethu:signature" in body["reasons"]


def test_attacks_are_logged_but_never_become_a_school_record(ready):
    for name in ("edited-claim", "replay", "impostor", "unapproved-issuer", "forged"):
        attack(ready, name)
    assert any(c["op"] == "verify" for c in ready.get("/calls").json())  # logged...
    assert ready.get("/disclosed").json() == []  # ...but never kept by a school
    assert all(w["last_school_check"] is None for w in ready.get("/workers").json())


def test_attack_needing_a_credential_says_so(client):
    r = client.post("/attacks/replay")
    assert r.status_code == 409 and r.json()["error"]["code"] == "NO_CREDENTIAL"


def test_unknown_attack_is_404(client):
    r = client.post("/attacks/sql-injection")
    assert r.status_code == 404 and r.json()["error"]["code"] == "UNKNOWN_ATTACK"
