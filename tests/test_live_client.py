"""LiveSethu (Phase 7) against the mock's logic over httpx.MockTransport. No socket is ever opened.

What these pin down: write spacing, one retry after a 429 and never more, no
retry after a timeout, the key only on team routes and never in output, error
mapping, and TLS that ignores a broken SSL_CERT_FILE.
"""
import json
import ssl
import threading
import time

import httpx
import pytest

from app.chain.base import SethuError
from app.chain.ids import POLICE_DID, WORKER_DIDS
from app.chain.live import LiveSethu, tls_context
from app.chain.mock import avita_mock
from app.chain.mock_http import MockSethuTransport
from app.chain.schemas import V2_ID

KEY = "fake-key-for-tests-only-0000"  # secret-ok: not a real key
BASE = "https://sethu.invalid"
HOLDER = WORKER_DIDS["W-02"]
CLAIMS = {"cleared_child_facing": True, "role_scope": "school_staff", "age_18_plus": True,
          "photo_sha256": "c" * 64, "national_registry_checked": True}


class FakeTime:
    def __init__(self):
        self.now = 1000.0
        self.sleeps: list[float] = []

    def monotonic(self):
        return self.now

    def sleep(self, seconds):
        self.sleeps.append(round(seconds, 3))
        self.now += seconds


@pytest.fixture
def rig():
    clock = FakeTime()
    transport = MockSethuTransport(avita_mock())
    client = LiveSethu(BASE, KEY, transport=transport, sleep=clock.sleep, monotonic=clock.monotonic)
    return client, transport, clock


def issue(client, **overrides):
    args = {"issuer_did": POLICE_DID, "schema_id": V2_ID, "holder_did": HOLDER, "claims": dict(CLAIMS),
            "valid_until": "2099-01-01T00:00:00Z", **overrides}
    return client.issue_credential(**args)


def present(client, cred, nonce="n-1", audience="school:a"):
    return client.create_presentation(credential_id=cred["credential_id"], holder_did=HOLDER,
                                      disclose=["role_scope", "photo_sha256"], nonce=nonce, audience=audience)


def failed(report):
    return [c["name"] for c in report["checks"] if not c["passed"]]


def posts_to(transport, path):
    return [r for r in transport.requests if r.method == "POST" and r.url.path == path]


# --- the demo's lifecycle through real HTTP code ------------------------------------------


def test_lifecycle_suspend_reinstate_revoke_through_http(rig):
    client, _transport, _clock = rig
    cred = issue(client)
    p = present(client, cred)["presentation"]
    assert client.verify(p, nonce="n-1", audience="school:a")["valid"] is True
    assert client.suspend(cred["credential_id"]) == {"revoked": False, "suspended": True}
    assert failed(client.verify(p, nonce="n-1", audience="school:a")) == ["suspension_status"]
    client.reinstate(cred["credential_id"])
    assert client.verify(p, nonce="n-1", audience="school:a")["valid"] is True
    client.revoke(cred["credential_id"])
    assert "revocation_status" in failed(client.verify(p, nonce="n-1", audience="school:a"))
    with pytest.raises(SethuError) as exc:
        client.reinstate(cred["credential_id"])
    assert (exc.value.status, exc.value.code) == (409, "CONFLICT")


def test_sethu_refusals_keep_status_and_code(rig):
    client, _transport, _clock = rig
    with pytest.raises(SethuError) as exc:
        client.create_presentation(credential_id="urn:uuid:not-ours", holder_did=HOLDER, disclose=[],
                                   nonce="n", audience="a")
    assert (exc.value.status, exc.value.code) == (404, "NOT_FOUND")


# --- write spacing --------------------------------------------------------------------


def test_writes_are_spaced_five_seconds_reads_are_not(rig):
    client, _transport, clock = rig
    cred = issue(client)  # first write: no wait
    present(client, cred)
    client.verify("not-a-token")
    assert clock.sleeps == []  # presentations and verify are not writes
    client.suspend(cred["credential_id"])
    client.reinstate(cred["credential_id"])
    assert clock.sleeps == [5.0, 5.0]


def test_a_write_after_a_long_pause_does_not_wait(rig):
    client, _transport, clock = rig
    cred = issue(client)
    clock.now += 60
    client.suspend(cred["credential_id"])
    assert clock.sleeps == []


# --- 429: one retry after Retry-After, never a loop ---------------------------------------


def test_429_waits_retry_after_then_sends_once_more(rig):
    client, transport, clock = rig
    transport.rate_limit = [3]
    cred = issue(client)
    assert cred["credential_id"].startswith("urn:uuid:")
    assert len(posts_to(transport, "/v1/credentials")) == 2
    assert 3 in clock.sleeps


def test_a_second_429_is_raised_not_retried(rig):
    client, transport, _clock = rig
    transport.rate_limit = [3, 3, 3]
    with pytest.raises(SethuError) as exc:
        issue(client)
    assert (exc.value.status, exc.value.code) == (429, "RATE_LIMITED")
    assert "Retry-After 3 s" in exc.value.message
    assert len(posts_to(transport, "/v1/credentials")) == 2


def test_a_long_retry_after_is_reported_not_slept(rig):
    client, transport, clock = rig
    transport.rate_limit = [120]
    with pytest.raises(SethuError) as exc:
        client.verify("anything")
    assert exc.value.status == 429
    assert len(transport.requests) == 1 and 120 not in clock.sleeps


def test_429_without_retry_after_is_not_retried():
    def limited(_request):
        return httpx.Response(429, json={"error": {"code": "RATE_LIMITED", "message": "slow down"}})

    transport = httpx.MockTransport(limited)
    client = LiveSethu(BASE, KEY, transport=transport, sleep=lambda _s: pytest.fail("must not sleep"))
    with pytest.raises(SethuError) as exc:
        client.verify("anything")
    assert exc.value.code == "RATE_LIMITED"


# --- failures that must never be retried -----------------------------------------------------


def test_a_timed_out_issue_is_not_retried():
    sent = []

    def hang(request):
        sent.append(request)
        raise httpx.ReadTimeout("no answer", request=request)

    client = LiveSethu(BASE, KEY, transport=httpx.MockTransport(hang), sleep=lambda _s: None)
    with pytest.raises(SethuError) as exc:
        issue(client)
    assert (exc.value.status, exc.value.code) == (504, "SETHU_TIMEOUT")
    assert "check before repeating" in exc.value.message
    assert len(sent) == 1


def test_an_unreachable_host_is_503_and_not_retried():
    sent = []

    def down(request):
        sent.append(request)
        raise httpx.ConnectError("connection refused", request=request)

    client = LiveSethu(BASE, KEY, transport=httpx.MockTransport(down), sleep=lambda _s: None)
    with pytest.raises(SethuError) as exc:
        client.revoke("urn:uuid:x")
    assert (exc.value.status, exc.value.code) == (503, "SETHU_UNREACHABLE")
    assert len(sent) == 1


@pytest.mark.parametrize("status", [500, 502])
def test_server_errors_are_raised_once(status):
    sent = []

    def broken(request):
        sent.append(request)
        return httpx.Response(status, json={"error": {"code": "CHAIN_UNAVAILABLE", "message": "node down"}})

    client = LiveSethu(BASE, KEY, transport=httpx.MockTransport(broken), sleep=lambda _s: None)
    with pytest.raises(SethuError) as exc:
        client.suspend("urn:uuid:x")
    assert (exc.value.status, exc.value.code) == (status, "CHAIN_UNAVAILABLE") and len(sent) == 1


def test_non_json_answers_are_reported():
    client = LiveSethu(BASE, KEY, transport=httpx.MockTransport(lambda _r: httpx.Response(500, text="<html>")),
                       sleep=lambda _s: None)
    with pytest.raises(SethuError) as exc:
        client.verify("x")
    assert exc.value.code == "HTTP_500"
    ok_but_html = LiveSethu(BASE, KEY, transport=httpx.MockTransport(lambda _r: httpx.Response(200, text="<html>")))
    with pytest.raises(SethuError) as exc:
        ok_but_html.verify("x")
    assert (exc.value.status, exc.value.code) == (502, "BAD_RESPONSE")


def test_validation_problems_are_listed():
    def refuse(_request):
        return httpx.Response(400, json={"error": {"code": "VALIDATION_FAILED", "message": "invalid claims",
                                                   "errors": ["role_scope is not one of the allowed values"]}})

    client = LiveSethu(BASE, KEY, transport=httpx.MockTransport(refuse))
    with pytest.raises(SethuError) as exc:
        issue(client)
    assert exc.value.code == "VALIDATION_FAILED" and "role_scope is not one of" in exc.value.message


# --- the key ------------------------------------------------------------------------


def test_key_goes_only_to_team_routes(rig):
    client, transport, _clock = rig
    cred = issue(client)
    client.verify(cred["credential"])
    issued, verified = posts_to(transport, "/v1/credentials")[0], posts_to(transport, "/v1/verify")[0]
    assert issued.headers["Authorization"] == f"Bearer {KEY}"
    assert "Authorization" not in verified.headers  # public route: the key stays home


def test_status_list_is_fetched_without_the_key():
    seen = []

    def public(request):
        seen.append(request)
        return httpx.Response(200, text="eyJ.status.list")

    client = LiveSethu(BASE, KEY, transport=httpx.MockTransport(public))
    assert client.status_list("sl-abc") == "eyJ.status.list"
    assert seen[0].url.path == "/status/sl-abc" and "Authorization" not in seen[0].headers


def test_key_never_appears_in_repr_or_errors(rig):
    client, _transport, _clock = rig
    assert KEY not in repr(client)
    with pytest.raises(SethuError) as exc:
        client.reinstate("urn:uuid:unknown")
    assert KEY not in str(exc.value) and KEY not in exc.value.message


def test_an_id_cannot_escape_its_path_segment(rig):
    client, transport, _clock = rig
    with pytest.raises(SethuError):
        client.suspend("urn:uuid:x/../../v1/dids")
    assert b"%2F" in transport.requests[-1].url.raw_path


def test_needs_a_key_and_https():
    with pytest.raises(ValueError):
        LiveSethu(BASE, "")
    with pytest.raises(ValueError):
        LiveSethu("http://sethu.invalid", KEY)


# --- TLS ------------------------------------------------------------------------------


def test_tls_ignores_a_broken_ssl_cert_file(monkeypatch, tmp_path):
    # P1's conda sets SSL_CERT_FILE to a file that does not exist; that broke the quota script on 3 Dec.
    monkeypatch.setenv("SSL_CERT_FILE", str(tmp_path / "missing" / "cacert.pem"))
    ctx = tls_context()
    assert ctx.verify_mode == ssl.CERT_REQUIRED and ctx.check_hostname
    assert ctx.cert_store_stats()["x509_ca"] > 0
    LiveSethu(BASE, KEY)  # builds without touching the network


def test_requests_are_json(rig):
    client, transport, _clock = rig
    issue(client)
    sent = posts_to(transport, "/v1/credentials")[0]
    assert sent.headers["Content-Type"] == "application/json"
    assert set(json.loads(sent.content)) == {"issuer_did", "schema_id", "holder_did", "claims", "valid_until"}


def test_verify_sends_nonce_and_audience_only_when_given(rig):
    client, transport, _clock = rig
    client.verify("x")  # the spec refuses unknown fields and non-string nonce/audience
    client.verify("x", nonce="n", audience="a")
    bare, bound = posts_to(transport, "/v1/verify")
    assert json.loads(bare.content) == {"credential": "x"}
    assert json.loads(bound.content) == {"credential": "x", "nonce": "n", "audience": "a"}


# --- review fixes: threads, Retry-After limit, key leaks ------------------------------------------


def test_writes_from_several_threads_still_leave_the_gap():
    # Real threads, real clock, a short gap: without the lock all four sends would land together.
    stamps: list[float] = []

    def answer(_request):
        stamps.append(time.monotonic())
        return httpx.Response(200, json={"revoked": False, "suspended": True})

    client = LiveSethu(BASE, KEY, transport=httpx.MockTransport(answer), write_gap=0.2)
    start = threading.Barrier(4)

    def work():
        start.wait()
        client.suspend("urn:uuid:x")

    threads = [threading.Thread(target=work) for _ in range(4)]
    for t in threads:
        t.start()
    for t in threads:
        t.join()
    stamps.sort()
    assert len(stamps) == 4
    assert min(b - a for a, b in zip(stamps, stamps[1:])) >= 0.1  # half the gap: slack for scheduling jitter


@pytest.mark.parametrize("retry_after, waited", [(30, True), (31, False)])
def test_retry_after_is_waited_up_to_30_seconds_and_no_further(rig, retry_after, waited):
    client, transport, clock = rig
    transport.rate_limit = [retry_after]
    if waited:
        client.verify("x")
        assert clock.sleeps == [30]
    else:
        with pytest.raises(SethuError) as exc:
            client.verify("x")
        assert exc.value.status == 429 and clock.sleeps == [] and len(transport.requests) == 1


def test_a_transport_error_that_quotes_the_key_does_not_carry_it_out():
    # h11 words an illegal header as "Illegal header value b'Bearer <key>'"; that text reaches the API answer.
    def boom(request):
        raise httpx.LocalProtocolError(f"Illegal header value b'Bearer {KEY}'", request=request)

    client = LiveSethu(BASE, KEY, transport=httpx.MockTransport(boom), sleep=lambda _s: None)
    with pytest.raises(SethuError) as exc:
        client.suspend("urn:uuid:x")
    assert exc.value.code == "SETHU_UNREACHABLE"
    assert KEY not in str(exc.value) and KEY not in exc.value.message


@pytest.mark.parametrize("bad", ["sk_sethu_abc\ndef", "sk sethu", "sk_sethu_…", "sk_sethu_abc\x00"])
def test_a_malformed_key_is_refused_without_echoing_it(bad):
    with pytest.raises(ValueError) as exc:
        LiveSethu(BASE, bad)
    assert bad not in str(exc.value)
