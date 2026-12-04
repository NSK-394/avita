"""The Phase 6 probe script rehearsed against the mock, through the real live client. No network.

The mock is built to the spec, so every probe should PASS here. On live Sethu a
FAIL is a finding, not a bug: it means Sethu differs from the spec or our reading.
"""
from datetime import datetime, timedelta, timezone

import httpx
from sethu_probe import CLAIMS_V2, PHOTO, Probe, main, reverify, table_rows

from app.chain.ids import POLICE_DID, WORKER_DIDS
from app.chain.live import LiveSethu
from app.chain.mock import avita_mock
from app.chain.mock_http import MockSethuTransport
from app.chain.schemas import V2_ID

KEY = "fake-key-for-tests-only-0000"  # secret-ok: not a real key
SPARE = "did:sethu:" + "5" * 32


class Time:
    def __init__(self):
        self.now = datetime(2026, 12, 4, 12, 0, tzinfo=timezone.utc)
        self.sleeps: list[float] = []

    def __call__(self):
        return self.now

    def sleep(self, seconds):
        self.sleeps.append(round(seconds, 1))
        self.now += timedelta(seconds=seconds)

    def monotonic(self):
        return self.now.timestamp()


def rig(tmp_path, *, approve_police=True):
    t = Time()
    mock = avita_mock(t)
    mock.add_did(SPARE)
    if not approve_police:
        mock._approved.discard((POLICE_DID, V2_ID))
    transport = MockSethuTransport(mock)
    client = LiveSethu("https://sethu.invalid", KEY, transport=transport, sleep=t.sleep, monotonic=t.monotonic)
    lines: list[str] = []
    probe = Probe(client, SPARE, now=t, sleep=t.sleep, out=lines.append, save_to=tmp_path / "saved.json")
    return probe, transport, t, lines


def writes(transport):
    return [r for r in transport.requests if r.method == "POST" and r.url.path != "/v1/verify"
            and r.url.path != "/v1/presentations"]


def test_every_probe_passes_against_the_mock(tmp_path):
    probe, _transport, _t, lines = rig(tmp_path)
    results = probe.run()
    assert [r.probe for r in results] == ["P0", "T0", "T1", "T2", "T4", "T8", "T5", "T6", "T3", "T7a", "T9", "T7b", "T10"]
    assert {r.outcome for r in results} == {"PASS"}, "\n".join(lines)


def test_writes_are_spaced_and_at_most_three_credentials(tmp_path):
    probe, transport, t, _lines = rig(tmp_path)
    probe.run()
    issued = [r for r in writes(transport) if r.url.path == "/v1/credentials"]
    assert len(issued) == 4  # T0, T7a (refused, nothing issued), T9, T10
    assert len(writes(transport)) == 8
    assert t.sleeps.count(5.0) >= 6  # back-to-back writes waited the full gap


def test_output_never_carries_tokens_claims_or_the_key(tmp_path):
    probe, _transport, _t, lines = rig(tmp_path)
    probe.run()
    text = "\n".join(lines + table_rows(probe.results))
    assert KEY not in text and "eyJ" not in text and PHOTO not in text


def test_stops_before_any_write_when_police_is_not_approved(tmp_path):
    probe, transport, _t, _lines = rig(tmp_path, approve_police=False)
    results = probe.run()
    assert [(r.probe, r.outcome) for r in results] == [("P0", "FAIL")]
    assert writes(transport) == []


def test_an_unexpected_answer_stops_the_run(tmp_path):
    probe, transport, _t, _lines = rig(tmp_path)
    transport.rate_limit = [3, 3]  # the very first call is rate limited twice
    results = probe.run()
    assert [(r.probe, r.outcome) for r in results] == [("--", "FAIL")]
    assert "429 RATE_LIMITED" in results[0].evidence
    assert writes(transport) == []


def intercept_issues(transport, replace):
    """`replace(n, request)` may answer the n-th (1-based) POST /v1/credentials instead of the mock."""
    inner, sent = transport.handler, []

    def handler(request):
        if request.method == "POST" and request.url.path == "/v1/credentials":
            sent.append(request)
            answer = replace(len(sent), request)
            if answer is not None:
                transport.requests.append(request)
                return answer
        return inner(request)

    transport.handler = handler
    return sent


def test_an_unexpected_error_mid_run_stops_before_the_next_write(tmp_path):
    probe, transport, _t, _lines = rig(tmp_path)
    down = httpx.Response(502, json={"error": {"code": "CHAIN_UNAVAILABLE", "message": "injected"}})
    sent = intercept_issues(transport, lambda n, _request: down if n == 3 else None)  # n=3 is T9
    results = probe.run()
    assert [(r.probe, r.outcome) for r in results][-2:] == [("T9", "FAIL"), ("--", "FAIL")]
    assert len(sent) == 3  # T0, T7a, T9: the rogue issue (T10) was never sent


def test_a_surprise_acceptance_cannot_push_the_probe_past_three_credentials(tmp_path):
    probe, transport, _t, _lines = rig(tmp_path)
    accepted = httpx.Response(201, json={"credential_id": "urn:uuid:surprise"})
    sent = intercept_issues(transport, lambda n, _request: accepted if n == 2 else None)  # n=2 is T7a, back-dated
    results = probe.run()
    assert ("T7a", "FAIL") in [(r.probe, r.outcome) for r in results]
    assert probe.issued == 3 and len(sent) == 3  # T0, T7a, T9; the rogue issue (T10) was refused by the probe itself
    assert results[-1].probe == "--" and "PROBE_BUDGET" in results[-1].evidence


def test_reverify_checks_the_saved_presentation_hours_later(tmp_path):
    probe, _transport, t, _lines = rig(tmp_path)
    probe.run()
    t.sleep(6 * 3600)
    out: list[str] = []
    result = reverify(probe.c, tmp_path / "saved.json", now=t, out=out.append)
    assert result.outcome == "PASS"  # the mock has no freshness limit; T11 finds out whether live does
    assert "6.0 h ago" in result.evidence and "revocation_status" in result.evidence


def issue_spare(probe, t):
    until = (t.now + timedelta(days=1)).strftime("%Y-%m-%dT%H:%M:%SZ")
    return probe.c.issue_credential(issuer_did=POLICE_DID, schema_id=V2_ID, holder_did=SPARE,
                                    claims=dict(CLAIMS_V2), valid_until=until)["credential_id"]


def test_disclosure_probe_passes_against_the_mock_and_spends_nothing(tmp_path):
    probe, transport, t, _lines = rig(tmp_path)
    cid = issue_spare(probe, t)
    results = probe.run_disclosure(cid)
    assert [(r.probe, r.outcome) for r in results] == [("P1", "PASS"), ("T12a", "PASS"), ("T12b", "PASS")]
    assert "age_18_plus" not in results[1].evidence and "role_scope" in results[1].evidence
    assert "role_scope" not in results[2].evidence  # nothing disclosed: only always-visible claims
    assert len(writes(transport)) == 1  # the setup issue above; T12 itself writes nothing
    assert 5.0 in t.sleeps  # the two presentations are spaced


def test_disclosure_probe_reports_a_schema_match_failure_with_its_detail(tmp_path):
    probe, transport, t, _lines = rig(tmp_path)
    cid = issue_spare(probe, t)
    inner = transport.handler

    def handler(request):
        response = inner(request)
        if request.url.path == "/v1/verify":
            report = response.json()
            for check in report["checks"]:
                if check["name"] == "schema_match":
                    check.update(passed=False, detail=f"missing required: age_18_plus ({PHOTO})")
            report["valid"] = False
            return httpx.Response(200, json=report)
        return response

    transport.handler = handler
    results = probe.run_disclosure(cid)
    assert [(r.probe, r.outcome) for r in results][1:] == [("T12a", "FAIL"), ("T12b", "FAIL")]
    assert "missing required: age_18_plus" in results[1].evidence
    assert PHOTO not in results[1].evidence and "<photo>" in results[1].evidence


def test_without_confirm_only_the_plan_is_printed(capsys):
    assert main([]) == 0
    assert "Nothing was sent" in capsys.readouterr().out


def test_refuses_a_demo_worker_did(monkeypatch, tmp_path, capsys):
    monkeypatch.chdir(tmp_path)  # no .env here
    monkeypatch.setenv("SETHU_MODE", "live")
    monkeypatch.setenv("SETHU_API_KEY", KEY)
    assert main(["--confirm", "--holder", WORKER_DIDS["W-01"]]) == 2
    assert "not a demo DID" in capsys.readouterr().out
