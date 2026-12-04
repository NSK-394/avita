"""The HTTP API P2's frontend uses (docs/api.md), in mock mode."""
from datetime import datetime, timedelta, timezone

import httpx
import pytest
from fastapi.testclient import TestClient

from app.chain.live import LiveSethu
from app.chain.mock import avita_mock
from app.chain.mock_http import MockSethuTransport
from app.config import load_settings
from app.main import create_app
from app.service import SCHOOL_A, SCHOOL_B

T0 = datetime(2026, 12, 4, 10, 0, tzinfo=timezone.utc)
SHOW = ["role_scope", "photo_sha256"]


class Clock:
    def __init__(self, now=T0):
        self.now = now

    def __call__(self):
        return self.now


def make_client(tmp_path, clock=None, **env):
    settings = load_settings(environ={"AVITA_DB_PATH": str(tmp_path / "api.db"), **env}, env_file=None)
    return TestClient(create_app(settings, clock=clock or Clock()))


def issue(c, ref, version="v2"):
    r = c.post("/credentials/issue", json={"worker_ref": ref, "schema_version": version})
    assert r.status_code == 201, r.text
    return r.json()


def onboard(c, ref, audience=SCHOOL_A, disclose=SHOW):
    p = c.post("/presentations", json={"worker_ref": ref, "audience": audience, "disclose": disclose}).json()
    return c.post("/verify", json={"presentation": p["presentation"], "audience": audience,
                                   "nonce": p["nonce"], "worker_ref": ref}).json()


def error(r, status, code):
    assert r.status_code == status, r.text
    body = r.json()
    assert set(body) == {"error"} and body["error"]["code"] == code
    return body["error"]


# --- workers and issuance -------------------------------------------------------------


def test_workers_lists_the_synthetic_seed(client):
    workers = client.get("/workers").json()
    assert [w["worker_ref"] for w in workers] == ["W-01", "W-02", "W-03"]
    assert all(w["credential"] is None and w["last_school_check"] is None for w in workers)


def test_issue_v2_makes_an_active_twelve_month_credential(client):
    body = issue(client, "W-01")
    cred = body["credential"]
    assert cred["schema_id"] == "avita-clearance-v2" and cred["status"] == "active"
    issued = datetime.fromisoformat(cred["issued_at"])
    until = datetime.strptime(cred["valid_until"], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    assert timedelta(days=364) < until - issued <= timedelta(days=366)


def test_reissue_replaces_the_current_credential(client):
    first = issue(client, "W-01", "v1")["credential"]["credential_id"]
    second = issue(client, "W-01", "v2")["credential"]["credential_id"]
    current = next(w for w in client.get("/workers").json() if w["worker_ref"] == "W-01")["credential"]
    assert first != second and current["credential_id"] == second


def test_issue_errors_use_the_error_shape(client):
    error(client.post("/credentials/issue", json={"worker_ref": "W-99"}), 404, "WORKER_NOT_FOUND")
    err = error(client.post("/credentials/issue", json={"worker_ref": "W-01", "schema_version": "v9"}),
                422, "VALIDATION_FAILED")
    assert any("schema_version" in e for e in err["errors"])


# --- the school check ------------------------------------------------------------------


def test_onboarding_check_is_cleared_and_school_learns_no_name(client):
    issue(client, "W-01")
    v = onboard(client, "W-01")
    assert set(v) == {"verification_id", "worker_ref", "audience", "result", "disclosed", "valid_until", "checked_at"}
    assert v["result"] == "cleared"
    assert set(v["disclosed"]) == {"cleared_child_facing", "national_registry_checked", "role_scope", "photo_sha256"}
    assert "age_18_plus" not in v["disclosed"]  # not chosen, so not seen
    assert "Test Driver 01" not in str(client.get("/disclosed").json())


def test_school_record_is_kept_for_the_nightly_check(client):
    issue(client, "W-02")
    onboard(client, "W-02")
    assert [(d["audience"], d["worker_ref"]) for d in client.get("/disclosed").json()] == [(SCHOOL_A, "W-02")]


def test_a_school_nonce_verifies_only_once(client):
    issue(client, "W-01")
    p = client.post("/presentations", json={"worker_ref": "W-01", "audience": SCHOOL_A, "disclose": SHOW}).json()
    body = {"presentation": p["presentation"], "audience": SCHOOL_A, "nonce": p["nonce"], "worker_ref": "W-01"}
    assert client.post("/verify", json=body).json()["result"] == "cleared"
    second = client.post("/verify", json=body).json()
    assert second["result"] == "not_cleared"
    assert second["disclosed"] == {} and second["valid_until"] is None


def test_school_issued_challenge_works_and_a_made_up_nonce_does_not(client):
    issue(client, "W-01")
    ch = client.post("/challenges", json={"audience": SCHOOL_A})
    assert ch.status_code == 201
    nonce = ch.json()["nonce"]
    p = client.post("/presentations", json={"worker_ref": "W-01", "audience": SCHOOL_A, "disclose": SHOW,
                                            "nonce": nonce}).json()
    assert p["nonce"] == nonce
    ok = client.post("/verify", json={"presentation": p["presentation"], "audience": SCHOOL_A,
                                      "nonce": nonce, "worker_ref": "W-01"}).json()
    assert ok["result"] == "cleared"
    p2 = client.post("/presentations", json={"worker_ref": "W-01", "audience": SCHOOL_A, "disclose": SHOW,
                                             "nonce": "made-up"}).json()
    bad = client.post("/verify", json={"presentation": p2["presentation"], "audience": SCHOOL_A,
                                       "nonce": "made-up", "worker_ref": "W-01"}).json()
    assert bad["result"] == "not_cleared"


def test_a_nonce_only_works_at_the_school_that_issued_it(client):
    issue(client, "W-01")
    nonce = client.post("/challenges", json={"audience": SCHOOL_B}).json()["nonce"]

    def check_at(audience):
        p = client.post("/presentations", json={"worker_ref": "W-01", "audience": audience, "disclose": SHOW,
                                                "nonce": nonce}).json()
        return client.post("/verify", json={"presentation": p["presentation"], "audience": audience,
                                            "nonce": nonce, "worker_ref": "W-01"}).json()["result"]

    assert check_at(SCHOOL_A) == "not_cleared"  # A never issued this nonce
    assert check_at(SCHOOL_B) == "cleared"  # and the refused try did not burn it


def test_photo_hash_must_be_disclosed(client):
    issue(client, "W-01")
    assert onboard(client, "W-01", disclose=["role_scope"])["result"] == "not_cleared"


def test_cannot_disclose_a_non_disclosable_claim(client):
    issue(client, "W-01")
    r = client.post("/presentations", json={"worker_ref": "W-01", "audience": SCHOOL_A,
                                            "disclose": ["cleared_child_facing"]})
    error(r, 422, "VALIDATION_FAILED")


def test_presenting_without_a_credential_is_409(client):
    error(client.post("/presentations", json={"worker_ref": "W-02", "audience": SCHOOL_A, "disclose": SHOW}),
          409, "NO_CREDENTIAL")


# --- status changes and case rules -------------------------------------------------------


def test_suspend_reinstate_revoke(client):
    issue(client, "W-01")
    assert client.post("/status/W-01/suspend").json()["credential"]["status"] == "suspended"
    assert client.post("/status/W-01/reinstate").json()["credential"]["status"] == "active"
    assert client.post("/status/W-01/revoke").json()["credential"]["status"] == "revoked"
    err = error(client.post("/status/W-01/reinstate"), 409, "CONFLICT")
    assert err["source"] == "sethu"


def test_unknown_status_action_is_rejected(client):
    issue(client, "W-01")
    error(client.post("/status/W-01/delete"), 422, "VALIDATION_FAILED")


def test_fir_only_flags_and_never_changes_status(client):
    issue(client, "W-01")
    fir = next(c for c in client.get("/cases").json() if c["event"] == "fir")
    assert fir["effect"] == "flag" and fir["state"] == "flag_only"
    error(client.post(f"/cases/{fir['case_id']}/approve"), 409, "FLAG_ONLY")
    assert client.get("/workers").json()[0]["credential"]["status"] == "active"


def test_chargesheet_approval_suspends_once(client):
    issue(client, "W-01")
    r = client.post("/cases/C-102/approve").json()
    assert r["case"]["state"] == "applied" and r["credential"]["status"] == "suspended"
    error(client.post("/cases/C-102/approve"), 409, "ALREADY_APPLIED")


def test_acquittal_reinstates_and_conviction_revokes(client):
    issue(client, "W-01")
    issue(client, "W-03")
    client.post("/cases/C-102/approve")
    assert client.post("/cases/C-103/approve").json()["credential"]["status"] == "active"
    assert client.post("/cases/C-104/approve").json()["credential"]["status"] == "revoked"


def test_case_approval_without_a_credential_leaves_the_case_pending(client):
    error(client.post("/cases/C-104/approve"), 409, "NO_CREDENTIAL")
    assert next(c for c in client.get("/cases").json() if c["case_id"] == "C-104")["state"] == "pending_review"


def test_unknown_case_is_404(client):
    error(client.post("/cases/C-999/approve"), 404, "CASE_NOT_FOUND")


# --- nightly re-check ---------------------------------------------------------------------


def test_nightly_follows_suspension_and_reinstatement_without_a_new_presentation(client):
    issue(client, "W-01")
    onboard(client, "W-01")
    assert client.post("/nightly-check").json()["results"][0]["result"] == "cleared"
    client.post("/cases/C-102/approve")
    night = client.post("/nightly-check").json()
    assert night["checked"] == 1 and night["results"][0]["result"] == "not_cleared"
    assert set(night["results"][0]) == {"audience", "worker_ref", "result"}  # no reason for the school (C2)
    client.post("/cases/C-103/approve")
    assert client.post("/nightly-check").json()["results"][0]["result"] == "cleared"


def test_nightly_marks_an_expired_credential_not_cleared(tmp_path):
    clock = Clock()
    with make_client(tmp_path, clock) as c:
        issue(c, "W-01")
        onboard(c, "W-01")
        clock.now = T0 + timedelta(days=366)
        assert c.post("/nightly-check").json()["results"][0]["result"] == "not_cleared"
        assert c.get("/workers").json()[0]["credential"]["status"] == "expired"


def test_v1_is_refused_after_the_cutoff_and_v2_is_not(tmp_path):
    with make_client(tmp_path, AVITA_V1_CUTOFF="2026-12-04T09:00:00+00:00") as c:
        issue(c, "W-01", "v1")
        assert onboard(c, "W-01")["result"] == "not_cleared"
        issue(c, "W-01", "v2")
        assert onboard(c, "W-01")["result"] == "cleared"


def test_v1_is_accepted_before_the_cutoff(tmp_path):
    with make_client(tmp_path, AVITA_V1_CUTOFF="2026-12-05T09:00:00+00:00") as c:
        issue(c, "W-01", "v1")
        assert onboard(c, "W-01")["result"] == "cleared"


# --- call log, reset, CORS, live placeholder ------------------------------------------------


def test_calls_lists_sethu_calls_newest_first(client):
    issue(client, "W-01")
    onboard(client, "W-01")
    calls = client.get("/calls").json()
    assert [c["op"] for c in calls] == ["verify", "create_presentation", "issue_credential"]
    assert calls[0]["summary"] == "valid" and calls[0]["ok"] is True
    assert client.get("/calls?limit=1").json()[0]["op"] == "verify"


def test_reset_clears_app_state_but_never_unrevokes(client):
    issue(client, "W-03")
    client.post("/cases/C-104/approve")
    body = client.post("/reset").json()
    assert "credentials" in " ".join(body["kept"])
    assert client.get("/calls").json() == []
    assert next(c for c in client.get("/cases").json() if c["case_id"] == "C-104")["state"] == "pending_review"
    w3 = next(w for w in client.get("/workers").json() if w["worker_ref"] == "W-03")
    assert w3["credential"]["status"] == "revoked"


def test_cors_allows_the_frontend_dev_server_only(client):
    headers = {"Access-Control-Request-Method": "POST"}
    ok = client.options("/verify", headers={**headers, "Origin": "http://localhost:5173"})
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:5173"
    bad = client.options("/verify", headers={**headers, "Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in bad.headers


def test_cors_origins_come_from_config(tmp_path):
    with make_client(tmp_path, AVITA_CORS_ORIGINS="https://avita-ui.example/") as c:
        r = c.get("/health", headers={"Origin": "https://avita-ui.example"})
        assert r.headers.get("access-control-allow-origin") == "https://avita-ui.example"


def test_live_mode_runs_the_demo_through_the_http_client(tmp_path):
    # The real LiveSethu code (paths, headers, spacing) against the mock's logic; no socket is opened.
    env = {"SETHU_MODE": "live", "SETHU_API_KEY": "fake-key-for-tests-only-0000",  # secret-ok: not a real key
           "AVITA_DB_PATH": str(tmp_path / "live.db")}
    settings = load_settings(environ=env, env_file=None)
    transport = MockSethuTransport(avita_mock(Clock()))
    live = LiveSethu(settings.sethu_base_url, settings.sethu_api_key, transport=transport, sleep=lambda _s: None)
    with TestClient(create_app(settings, clock=Clock(), sethu=live)) as c:
        issue(c, "W-01")
        assert onboard(c, "W-01")["result"] == "cleared"
        c.post("/cases/C-102/approve")
        assert c.post("/nightly-check").json()["results"][0]["result"] == "not_cleared"
        assert c.post("/attacks/replay").json()["rejected"] is True
        calls = c.get("/calls").json()
    assert {call["mode"] for call in calls} == {"live"}
    paths = [r.url.path for r in transport.requests]
    assert "/v1/credentials" in paths and "/v1/verify" in paths and any(p.endswith("/suspend") for p in paths)


def test_live_mode_timeout_reaches_the_ui_as_504(tmp_path):
    def hang(request):
        raise httpx.ReadTimeout("no answer", request=request)

    env = {"SETHU_MODE": "live", "SETHU_API_KEY": "fake-key-for-tests-only-0000",  # secret-ok: not a real key
           "AVITA_DB_PATH": str(tmp_path / "live.db")}
    settings = load_settings(environ=env, env_file=None)
    live = LiveSethu(settings.sethu_base_url, settings.sethu_api_key, transport=httpx.MockTransport(hang),
                     sleep=lambda _s: None)
    with TestClient(create_app(settings, sethu=live)) as c:
        err = error(c.post("/credentials/issue", json={"worker_ref": "W-01"}), 504, "SETHU_TIMEOUT")
    assert err["source"] == "sethu" and "check before repeating" in err["message"]


def test_validation_errors_never_echo_input_values(client):
    secretish = "x" * 600
    r = client.post("/challenges", json={"audience": secretish})
    error(r, 422, "VALIDATION_FAILED")
    assert secretish not in r.text


@pytest.mark.parametrize("path", ["/workers", "/cases", "/calls", "/disclosed"])
def test_read_endpoints_answer_200(client, path):
    assert client.get(path).status_code == 200


# --- reviewer findings (Phase 4) ----------------------------------------------------------


def test_status_change_reaches_a_school_record_of_an_older_credential(client):
    issue(client, "W-01", "v1")
    onboard(client, "W-01")  # the school keeps the v1 presentation
    issue(client, "W-01", "v2")  # re-issue: v1 is no longer current, but still live on Sethu
    client.post("/cases/C-102/approve")
    assert client.post("/nightly-check").json()["results"][0]["result"] == "not_cleared"


def test_no_new_clearance_after_an_applied_conviction(client):
    issue(client, "W-03")
    client.post("/cases/C-104/approve")
    error(client.post("/credentials/issue", json={"worker_ref": "W-03"}), 409, "CONVICTED")


def test_reset_never_reopens_clearance_for_a_convicted_worker(client):
    # Security review: /reset puts C-104 back to pending, but W-03's credential stays revoked on Sethu.
    issue(client, "W-03")
    client.post("/cases/C-104/approve")
    client.post("/reset")
    error(client.post("/credentials/issue", json={"worker_ref": "W-03"}), 409, "CONVICTED")


def test_a_suspended_worker_gets_no_fresh_unsuspended_credential(client):
    # Security review: a v1 -> v2 re-issue while suspended would otherwise clear the worker again.
    issue(client, "W-01", "v1")
    client.post("/cases/C-102/approve")  # chargesheet -> suspend
    client.post("/reset")  # cases back to pending; the suspension on Sethu stays
    error(client.post("/credentials/issue", json={"worker_ref": "W-01", "schema_version": "v2"}), 409, "SUSPENDED")
    client.post("/status/W-01/reinstate")
    assert client.post("/credentials/issue", json={"worker_ref": "W-01", "schema_version": "v2"}).status_code == 201


def test_a_direct_police_revoke_also_blocks_reissue(client):
    issue(client, "W-01")
    client.post("/status/W-01/revoke")
    error(client.post("/credentials/issue", json={"worker_ref": "W-01"}), 409, "CONVICTED")


def test_post_from_a_foreign_page_is_refused_before_anything_runs(client):
    issue(client, "W-01")
    r = client.post("/status/W-01/revoke", headers={"Origin": "https://evil.example"})
    error(r, 403, "ORIGIN_NOT_ALLOWED")
    assert client.get("/workers").json()[0]["credential"]["status"] == "active"
    assert client.post("/status/W-01/suspend", headers={"Origin": "http://localhost:5173"}).status_code == 200


def test_a_database_is_tied_to_one_sethu_mode(tmp_path):
    with make_client(tmp_path):
        pass
    env = {"SETHU_MODE": "live", "SETHU_API_KEY": "fake-key-for-tests-only-0000"}  # secret-ok: not a real key
    with pytest.raises(RuntimeError, match="mock"):
        make_client(tmp_path, **env)


def test_mock_restart_starts_a_fresh_demo(tmp_path):
    with make_client(tmp_path) as c:
        issue(c, "W-01")
        c.post("/cases/C-102/approve")
    with make_client(tmp_path) as c:
        assert c.get("/workers").json()[0]["credential"] is None
        assert next(x for x in c.get("/cases").json() if x["case_id"] == "C-102")["state"] == "pending_review"


def test_a_report_marked_invalid_is_never_cleared(client):
    issue(client, "W-01")
    sethu = client.app.state.avita.sethu
    real_verify = sethu.verify
    sethu.verify = lambda *a, **k: {**real_verify(*a, **k), "valid": False}
    assert onboard(client, "W-01")["result"] == "not_cleared"
