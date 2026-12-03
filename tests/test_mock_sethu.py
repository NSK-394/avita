"""The mock Sethu answers like the spec (openapi.yaml v0.1.0) and like a standard SD-JWT."""
from datetime import datetime, timedelta, timezone

import pytest

from app.attacks import forge_signature, tamper_disclosure
from app.chain.base import CHECK_ORDER, SethuError
from app.chain.ids import POLICE_DID, ROGUE_DID, WORKER_DIDS
from app.chain.mock import MockSethu, avita_mock
from app.chain.schemas import SCHEMAS, V1_ID, V2_ID
from app.chain.sdjwt import read_disclosure, read_jws, split, to_json_b64

T0 = datetime(2026, 12, 4, 10, 0, tzinfo=timezone.utc)
UNTIL = "2027-12-04T10:00:00Z"
W1, W2 = WORKER_DIDS["W-01"], WORKER_DIDS["W-02"]
PHOTO = "a" * 64
CLAIMS_V2 = {"cleared_child_facing": True, "role_scope": "school_transport", "age_18_plus": True,
             "photo_sha256": PHOTO, "national_registry_checked": True}


class Clock:
    def __init__(self, now=T0):
        self.now = now

    def __call__(self):
        return self.now


@pytest.fixture
def clock():
    return Clock()


@pytest.fixture
def sethu(clock):
    return avita_mock(clock)


def issue(sethu, holder=W1, schema=V2_ID, claims=None, issuer=POLICE_DID, until=UNTIL):
    return sethu.issue_credential(issuer_did=issuer, schema_id=schema, holder_did=holder,
                                  claims=dict(CLAIMS_V2 if claims is None else claims), valid_until=until)


def present(sethu, cred, holder=W1, disclose=("role_scope", "photo_sha256"), nonce="n-1", audience="school:a"):
    return sethu.create_presentation(credential_id=cred["credential_id"], holder_did=holder,
                                     disclose=list(disclose), nonce=nonce, audience=audience)["presentation"]


def failed(report):
    return [c["name"] for c in report["checks"] if not c["passed"]]


# --- issuance -------------------------------------------------------------------


def test_issue_returns_spec_credential_shape(sethu):
    cred = issue(sethu)
    assert set(cred) == {"credential_id", "format", "issuer_did", "holder_did", "schema_id", "credential", "status", "created_at"}
    assert cred["format"] == "vc+sd-jwt"
    assert cred["credential_id"].startswith("urn:uuid:")
    assert set(cred["status"]) == {"revocation", "suspension"}
    assert cred["credential"].endswith("~")  # SD-JWT with every disclosure, no key binding


def test_disclosable_claims_are_disclosures_and_the_rest_is_signed_in_clear(sethu):
    sd = split(issue(sethu)["credential"])
    disclosed = {read_disclosure(d)[1] for d in sd.disclosures}
    _h, payload, _si, _sig = read_jws(sd.jws)
    assert disclosed == set(SCHEMAS[V2_ID]["disclosable"])
    assert payload["cleared_child_facing"] is True and payload["national_registry_checked"] is True
    assert not disclosed & set(payload)  # a disclosable claim never sits in clear text
    assert len(payload["_sd"]) == len(sd.disclosures)


def test_issuance_is_deterministic(clock):
    assert issue(avita_mock(clock))["credential"] == issue(avita_mock(clock))["credential"]


@pytest.mark.parametrize("kwargs,status,code", [
    ({"issuer": "did:sethu:not-ours"}, 404, "NOT_FOUND"),
    ({"schema": "someone-elses-schema"}, 409, "SCHEMA_NOT_APPROVED"),
    ({"holder": "did:sethu:does-not-resolve"}, 400, "VALIDATION_FAILED"),
    ({"until": "2026-12-04T09:59:59Z"}, 400, "VALIDATION_FAILED"),  # valid_until must be later than now
    ({"until": "next year"}, 400, "VALIDATION_FAILED"),
    ({"claims": {**CLAIMS_V2, "role_scope": "pilot"}}, 400, "VALIDATION_FAILED"),
    ({"claims": {**CLAIMS_V2, "photo_sha256": "not-hex"}}, 400, "VALIDATION_FAILED"),
    ({"claims": {k: v for k, v in CLAIMS_V2.items() if k != "age_18_plus"}}, 400, "VALIDATION_FAILED"),
    ({"claims": {**CLAIMS_V2, "cleared_child_facing": False}}, 400, "VALIDATION_FAILED"),
])
def test_issue_refusals_match_the_spec(sethu, kwargs, status, code):
    with pytest.raises(SethuError) as exc:
        issue(sethu, **kwargs)
    assert (exc.value.status, exc.value.code) == (status, code)


def test_unapproved_issuer_is_refused_at_issuance(clock):
    sethu = MockSethu(clock=clock)
    sethu.add_did(ROGUE_DID)
    sethu.add_did(W1)
    sethu.add_schema(V1_ID, SCHEMAS[V1_ID])
    with pytest.raises(SethuError) as exc:
        issue(sethu, issuer=ROGUE_DID, schema=V1_ID, claims={k: v for k, v in CLAIMS_V2.items() if k != "national_registry_checked"})
    assert (exc.value.status, exc.value.code) == (403, "ISSUER_NOT_APPROVED")


def test_pending_schema_is_refused(clock):
    sethu = MockSethu(clock=clock)
    sethu.add_did(POLICE_DID)
    sethu.add_did(W1)
    sethu.add_schema(V2_ID, SCHEMAS[V2_ID], status="pending")
    with pytest.raises(SethuError) as exc:
        issue(sethu)
    assert exc.value.code == "SCHEMA_NOT_APPROVED"


# --- presentation and verification -------------------------------------------------


def test_valid_presentation_passes_every_check_in_spec_order(sethu):
    report = sethu.verify(present(sethu, issue(sethu)), nonce="n-1", audience="school:a")
    assert [c["name"] for c in report["checks"]] == list(CHECK_ORDER)
    assert report["valid"] is True
    assert report["issuer"] == POLICE_DID and report["holder"] == W1 and report["schema_id"] == V2_ID


def test_presentation_reveals_only_chosen_claims(sethu):
    report = sethu.verify(present(sethu, issue(sethu), disclose=["photo_sha256"]), nonce="n-1", audience="school:a")
    assert report["valid"] is True
    assert "photo_sha256" in report["claims"]
    assert "role_scope" not in report["claims"] and "age_18_plus" not in report["claims"]
    assert report["claims"]["cleared_child_facing"] is True  # not disclosable: always shown


def test_report_has_exactly_the_spec_fields(sethu):
    report = sethu.verify(present(sethu, issue(sethu)))
    assert set(report) == {"valid", "format", "issuer", "holder", "schema_id", "credential_id", "claims", "checks"}
    assert all(set(c) == {"name", "passed", "detail"} for c in report["checks"])


def test_garbage_fails_only_the_format_check(sethu):
    report = sethu.verify("not a credential")
    assert report["valid"] is False
    assert [c["name"] for c in report["checks"]] == ["format"]
    assert report["claims"] is None


def _crafted(payload, signature="c2ln"):
    return f"{to_json_b64({'alg': 'HS256'})}.{to_json_b64(payload)}.{signature}~"


@pytest.mark.parametrize("token", [
    _crafted({"iss": [1]}),
    _crafted({"iss": POLICE_DID, "jti": {"a": 1}}),
    _crafted({"iss": POLICE_DID, "_sd": 5}),
    _crafted({"iss": POLICE_DID, "_sd": [[1]]}),
    _crafted({"iss": POLICE_DID}, signature="é"),  # non-ASCII signature
])
def test_crafted_tokens_get_a_format_failure_not_a_crash(sethu, token):
    report = sethu.verify(token, nonce="n-1", audience="school:a")  # verify always answers with a report
    assert report["valid"] is False
    assert [c["name"] for c in report["checks"]] == ["format"]


def test_credential_without_nonce_has_no_holder_binding_check(sethu):
    report = sethu.verify(issue(sethu)["credential"])
    assert report["valid"] is True
    assert "holder_binding" not in [c["name"] for c in report["checks"]]


def test_bare_credential_fails_holder_binding_when_a_nonce_is_asked(sethu):
    assert failed(sethu.verify(issue(sethu)["credential"], nonce="n-1")) == ["holder_binding"]


def test_only_the_subject_can_present(sethu):
    with pytest.raises(SethuError) as exc:
        present(sethu, issue(sethu, holder=W1), holder=W2)
    assert (exc.value.status, exc.value.code) == (404, "NOT_FOUND")


def test_cannot_disclose_a_claim_the_schema_keeps_visible(sethu):
    with pytest.raises(SethuError) as exc:
        present(sethu, issue(sethu), disclose=["cleared_child_facing"])
    assert exc.value.code == "VALIDATION_FAILED"


@pytest.mark.parametrize("nonce,audience", [("", "school:a"), ("n", ""), ("n" * 513, "school:a")])
def test_nonce_and_audience_must_be_1_to_512_chars(sethu, nonce, audience):
    with pytest.raises(SethuError):
        present(sethu, issue(sethu), nonce=nonce, audience=audience)


@pytest.mark.parametrize("nonce,audience", [("other", "school:a"), ("n-1", "school:b")])
def test_replay_with_another_nonce_or_audience_fails_holder_binding(sethu, nonce, audience):
    assert failed(sethu.verify(present(sethu, issue(sethu)), nonce=nonce, audience=audience)) == ["holder_binding"]


def test_edited_disclosure_fails_signature(sethu):
    edited = tamper_disclosure(present(sethu, issue(sethu)), "role_scope", "school_staff")
    assert "signature" in failed(sethu.verify(edited, nonce="n-1", audience="school:a"))


def test_payload_signed_with_another_key_fails_signature(sethu):
    forged = forge_signature(present(sethu, issue(sethu)), validUntil="2036-12-31T23:59:59Z")
    assert "signature" in failed(sethu.verify(forged, nonce="n-1", audience="school:a"))


def test_rogue_issuer_approved_on_chain_passes_sethu(sethu):
    claims = {k: v for k, v in CLAIMS_V2.items() if k != "national_registry_checked"}
    report = sethu.verify(present(sethu, issue(sethu, issuer=ROGUE_DID, schema=V1_ID, claims=claims)),
                          nonce="n-1", audience="school:a")
    assert report["valid"] is True  # Sethu is a ledger: the app's allow-list must reject this


def test_expired_credential_fails_validity_period(sethu, clock):
    p = present(sethu, issue(sethu))
    clock.now = T0 + timedelta(days=366)
    assert failed(sethu.verify(p, nonce="n-1", audience="school:a")) == ["validity_period"]


# --- status ------------------------------------------------------------------------------


def test_suspend_then_reinstate_flips_the_stored_presentation(sethu):
    cred = issue(sethu)
    p = present(sethu, cred)
    assert sethu.suspend(cred["credential_id"]) == {"revoked": False, "suspended": True}
    assert failed(sethu.verify(p, nonce="n-1", audience="school:a")) == ["suspension_status"]
    assert sethu.reinstate(cred["credential_id"]) == {"revoked": False, "suspended": False}
    assert sethu.verify(p, nonce="n-1", audience="school:a")["valid"] is True


def test_revoke_is_permanent(sethu):
    cred = issue(sethu)
    assert sethu.revoke(cred["credential_id"]) == {"revoked": True, "suspended": False}
    with pytest.raises(SethuError) as exc:
        sethu.reinstate(cred["credential_id"])
    assert (exc.value.status, exc.value.code) == (409, "CONFLICT")
    assert failed(sethu.verify(present(sethu, cred), nonce="n-1", audience="school:a")) == ["revocation_status"]


def test_status_change_on_unknown_credential_is_404(sethu):
    with pytest.raises(SethuError) as exc:
        sethu.suspend("urn:uuid:00000000-0000-0000-0000-000000000000")
    assert exc.value.status == 404
