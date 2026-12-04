"""Phase 6 live probes: what the real Sethu does, before the demo relies on it. Run by P1 only.

    .venv/Scripts/python -m tests.sethu_probe                                  # the plan; sends nothing
    .venv/Scripts/python -m tests.sethu_probe --holder did:sethu:... --confirm  # runs T0-T10 (~3 min)
    .venv/Scripts/python -m tests.sethu_probe --reverify --confirm             # T11, hours later

Needs SETHU_MODE=live and SETHU_API_KEY in the shell or .env. pytest does not
collect this file, and the tests' network guard would block it anyway; the
logic is rehearsed against the mock in tests/test_probe_against_mock.py.

Uses the app's own live client, so writes are spaced 5 s apart and a 429 is
retried once at most. Prints credential IDs and check names only: never the
key, tokens or claim values. Ends with rows to paste into docs/sethu-tests.md.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import time
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from pathlib import Path

from app.attacks import forge_signature, tamper_disclosure
from app.chain.base import SethuError
from app.chain.ids import POLICE_DID, ROGUE_DID, WORKER_DIDS
from app.chain.live import WRITE_GAP_S, LiveSethu
from app.chain.schemas import V1_ID, V2_ID
from app.config import ConfigError, load_settings
from app.service import SCHOOL_DISCLOSURE

IST = timezone(timedelta(hours=5, minutes=30))
AUD_A, AUD_B = "school:probe-a", "school:probe-b"
PHOTO = hashlib.sha256(b"avita synthetic probe photo").hexdigest()  # synthetic, like every claim here
CLAIMS_V1 = {"cleared_child_facing": True, "role_scope": "school_staff", "age_18_plus": True, "photo_sha256": PHOTO}
CLAIMS_V2 = {**CLAIMS_V1, "national_registry_checked": True}
SHOW_ALL = ["role_scope", "age_18_plus", "photo_sha256"]
EXPIRY_S = 70  # T7b: a credential that expires during the run
MAX_CREDENTIALS = 3  # the quota promised in PLAN; enforced in Probe._issue, even if a probe surprises us
SAVED = Path("avita-probe-presentation.json")  # git-ignored; read by --reverify (T11)
_TIME_FMT = "%Y-%m-%dT%H:%M:%SZ"

PLAN = """\
Avita Phase 6 live probes (Sethu)

Reads first: P0 police approved for avita-clearance-v2 (stops if not).
T0  issue (police, v2) to --holder, present, verify          1 credential
T1  suspend, re-verify the SAME presentation                 (nightly check relies on this)
T2  reinstate, re-verify
T4  replay: other audience; other nonce                       reads only
T8  edited claim; forged signature                            reads only
T5  public status list without our key                        read only
T6  present with a DID that is not the subject                no credential
T3  revoke, re-verify, then reinstate (expect 409)
T7a issue with valid_until in the past (expect 400)          no credential
T9  re-issue to the same holder after the revoke              1 credential, expires in 70 s
T7b verify it before and after it expires                     waits ~80 s
T10 rogue issuer: 403 if not approved; else Sethu accepts     0 or 1 credential
T11 (--reverify, hours later) is the T0 presentation's holder binding still accepted?
T12 (--disclosure CREDENTIAL_ID, with --holder) present a still-valid credential twice: showing
    only the school's claims (role_scope, photo_sha256), then nothing. Does schema_match still
    pass with claims withheld? Also reads police's v1 approval (P1). No credential, no status write.

Cost: at most 3 credentials, 8 writes 5 s apart, no DIDs, no schemas. About 3 minutes.
--holder must be a SPARE holder DID of our team, never a demo worker's: T3 revokes, T9 re-issues."""


@dataclass
class Result:
    probe: str
    test: str
    expectation: str
    outcome: str  # PASS | FAIL | INFO
    evidence: str


def failed(report: dict) -> list[str]:
    return [c["name"] for c in report["checks"] if not c["passed"]]


class Probe:
    def __init__(self, client: LiveSethu, holder: str, *, now: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
                 sleep: Callable[[float], None] = time.sleep, out: Callable[[str], None] = print,
                 save_to: Path | None = SAVED) -> None:
        self.c = client
        self.holder = holder
        self.now = now
        self.sleep = sleep
        self.out = out
        self.save_to = save_to
        self.results: list[Result] = []
        self.issued = 0  # credentials Sethu accepted so far

    def record(self, probe: str, test: str, expectation: str, ok: bool, evidence: str, *, info: bool = False) -> None:
        outcome = "INFO" if info else ("PASS" if ok else "FAIL")
        self.results.append(Result(probe, test, expectation, outcome, evidence))
        self.out(f"{probe:<4} {outcome:<4}  {test}: {evidence}")

    def run(self) -> list[Result]:
        return self._guarded(self._run)

    def run_disclosure(self, credential_id: str) -> list[Result]:
        """T12: spends no credential; needs a still-valid credential whose subject is the holder."""
        return self._guarded(lambda: self._disclosure(credential_id))

    def _guarded(self, steps: Callable[[], None]) -> list[Result]:
        try:
            steps()
        except SethuError as exc:  # anything not expected: stop, never push on with more writes
            self.record("--", "stopped on an unexpected Sethu answer", "no unexpected errors", False,
                        f"{exc.status} {exc.code}: {exc.message}")
        return self.results

    # --- the probes, in order ---------------------------------------------------------------

    def _run(self) -> None:
        status = self._issuer_status(POLICE_DID, V2_ID)
        self.record("P0", "police approved for avita-clearance-v2", "Approved", status == "Approved", f"status {status}")
        if status != "Approved":
            self.out("     Stopped before any write. Ask the organiser to approve the police DID for v2.")
            return

        a = self._issue(POLICE_DID, V2_ID, CLAIMS_V2, self._until(days=1))
        pa = self._present(a, "probe-n1", AUD_A)
        r = self._verify(pa, "probe-n1", AUD_A)
        shown = sorted(k for k in (r.get("claims") or {}) if k != "id")
        self.record("T0", "issue, present, verify", "valid", r["valid"],
                    f"{a['credential_id']}; failed {failed(r)}; claims shown {shown}")
        self._save(pa, "probe-n1", AUD_A)

        self.c.suspend(a["credential_id"])
        r = self._verify(pa, "probe-n1", AUD_A)
        self.record("T1", "suspend, re-verify the same presentation", "only suspension_status fails",
                    failed(r) == ["suspension_status"], f"failed {failed(r)}")

        self.c.reinstate(a["credential_id"])
        r = self._verify(pa, "probe-n1", AUD_A)
        self.record("T2", "reinstate, re-verify", "valid", r["valid"], f"failed {failed(r)}")

        other_aud = self._verify(pa, "probe-n1", AUD_B)
        other_nonce = self._verify(pa, "probe-other-nonce", AUD_A)
        self.record("T4", "replay: other audience, other nonce", "holder_binding fails in both",
                    "holder_binding" in failed(other_aud) and "holder_binding" in failed(other_nonce),
                    f"other audience {failed(other_aud)}; other nonce {failed(other_nonce)}")

        edited = self._verify(tamper_disclosure(pa, "role_scope", "school_transport"), "probe-n1", AUD_A)
        forged = self._verify(forge_signature(pa, validUntil="2036-12-31T23:59:59Z"), "probe-n1", AUD_A)
        self.record("T8", "edited claim, forged signature", "both invalid",
                    not edited["valid"] and not forged["valid"],
                    f"edited {failed(edited)}; forged {failed(forged)}")

        list_id = ((a.get("status") or {}).get("suspension") or {}).get("list_id")
        if list_id:
            jws = self.c.status_list(list_id)
            self.record("T5", "status list readable without our key", "200 and a compact JWS",
                        jws.count(".") == 2, f"{list_id}: {len(jws)} characters")
        else:
            self.record("T5", "status list readable without our key", "a list_id on the credential", False,
                        "the credential named no suspension list")

        try:
            self.c.create_presentation(credential_id=a["credential_id"], holder_did=WORKER_DIDS["W-02"],
                                       disclose=[], nonce="probe-n6", audience=AUD_A)
            self.record("T6", "present with a DID that is not the subject", "404", False, "Sethu presented it")
        except SethuError as exc:
            self.record("T6", "present with a DID that is not the subject", "404", exc.status == 404,
                        f"{exc.status} {exc.code}")
            self._stop_unless(exc, 404)

        self.c.revoke(a["credential_id"])
        r = self._verify(pa, "probe-n1", AUD_A)
        unexpected = None
        try:
            self.c.reinstate(a["credential_id"])
            answer = "200 (reinstated!)"
            conflict = False
        except SethuError as exc:
            answer = f"{exc.status} {exc.code}"
            conflict = (exc.status, exc.code) == (409, "CONFLICT")
            unexpected = None if exc.status == 409 else exc
        self.record("T3", "revoke, re-verify, reinstate", "revocation_status fails; reinstate 409 CONFLICT",
                    "revocation_status" in failed(r) and conflict, f"failed {failed(r)}; reinstate {answer}")
        if unexpected is not None:
            raise unexpected

        try:
            self._issue(POLICE_DID, V2_ID, CLAIMS_V2, self._until(days=-1))
            self.record("T7a", "issue with valid_until in the past", "400, nothing issued", False,
                        "Sethu issued it (1 credential spent)")
        except SethuError as exc:
            self.record("T7a", "issue with valid_until in the past", "400, nothing issued", exc.status == 400,
                        f"{exc.status} {exc.code}")
            self._stop_unless(exc, 400)

        until = self._until(seconds=EXPIRY_S)
        try:
            b = self._issue(POLICE_DID, V2_ID, CLAIMS_V2, until)
        except SethuError as exc:
            self.record("T9", "re-issue to the same holder after a revoke", "201", False, f"{exc.status} {exc.code}")
            raise  # not the expected 201: stop before any more writes
        self.record("T9", "re-issue to the same holder after a revoke", "201", True, b["credential_id"])
        pb = self._present(b, "probe-n2", AUD_A)
        before = self._verify(pb, "probe-n2", AUD_A)
        wait = (datetime.strptime(until, _TIME_FMT).replace(tzinfo=timezone.utc) - self.now()).total_seconds() + 10
        self.out(f"     waiting {max(wait, 0):.0f} s for the T9 credential to expire ...")
        if wait > 0:
            self.sleep(wait)
        after = self._verify(pb, "probe-n2", AUD_A)
        self.record("T7b", "verify before and after valid_until", "valid, then validity_period fails",
                    before["valid"] and "validity_period" in failed(after),
                    f"before {failed(before)}; after {failed(after)}")

        rogue = self._issuer_status(ROGUE_DID, V1_ID)
        try:
            rc = self._issue(ROGUE_DID, V1_ID, CLAIMS_V1, self._until(days=1))
        except SethuError as exc:
            self.record("T10", f"rogue issuer (chain status {rogue})", "403 ISSUER_NOT_APPROVED when not approved",
                        rogue != "Approved" and (exc.status, exc.code) == (403, "ISSUER_NOT_APPROVED"),
                        f"{exc.status} {exc.code}: Sethu blocks it at issuance")
            self._stop_unless(exc, 403)
        else:
            r = self._verify(self._present(rc, "probe-n3", AUD_A), "probe-n3", AUD_A)
            self.record("T10", f"rogue issuer (chain status {rogue})", "Approved: Sethu accepts, Avita's allow-list rejects",
                        rogue == "Approved" and r["valid"],
                        f"{rc['credential_id']}; Sethu valid={r['valid']}, failed {failed(r)}")

    def _disclosure(self, credential_id: str) -> None:
        v1 = self._issuer_status(POLICE_DID, V1_ID)
        self.record("P1", "police approved for avita-clearance-v1", "Approved", v1 == "Approved", f"status {v1}")
        for probe, disclose in (("T12a", list(SCHOOL_DISCLOSURE)), ("T12b", [])):
            if probe != "T12a":
                self.sleep(WRITE_GAP_S)  # a presentation is a POST too: stay clear of the burst limit
            nonce = f"probe-{probe.lower()}"
            p = self.c.create_presentation(credential_id=credential_id, holder_did=self.holder, disclose=disclose,
                                           nonce=nonce, audience=AUD_A)["presentation"]
            r = self._verify(p, nonce, AUD_A)
            shown = sorted(k for k in (r.get("claims") or {}) if k != "id")
            leaked = sorted((set(SHOW_ALL) - set(disclose)) & set(shown))
            schema = next((c for c in r["checks"] if c["name"] == "schema_match"), {})
            why = "" if schema.get("passed") else f"; schema_match detail: {str(schema.get('detail'))[:160]}"
            self.record(probe, f"selective disclosure, show {disclose or 'nothing'}",
                        "schema_match passes; withheld claims stay hidden",
                        bool(schema.get("passed")) and not leaked,
                        f"failed {failed(r)}; claims shown {shown}{why}".replace(PHOTO, "<photo>"))

    # --- helpers ------------------------------------------------------------------------

    def _issuer_status(self, did: str, schema_id: str) -> str:
        try:
            return str(self.c.issuer_status(did, schema_id).get("status"))
        except SethuError as exc:
            if exc.status == 404:
                return "none"
            raise

    def _issue(self, issuer: str, schema_id: str, claims: dict, valid_until: str) -> dict:
        if self.issued >= MAX_CREDENTIALS:  # e.g. T7a was accepted when it should have been refused
            raise SethuError(0, "PROBE_BUDGET", f"{MAX_CREDENTIALS} credentials already issued; not spending more")
        cred = self.c.issue_credential(issuer_did=issuer, schema_id=schema_id, holder_did=self.holder,
                                       claims=dict(claims), valid_until=valid_until)
        self.issued += 1
        return cred

    @staticmethod
    def _stop_unless(exc: SethuError, status: int) -> None:
        """Some probes expect a refusal. Any other error is unexpected: stop before more writes (run() reports it)."""
        if exc.status != status:
            raise exc

    def _present(self, cred: dict, nonce: str, audience: str) -> str:
        return self.c.create_presentation(credential_id=cred["credential_id"], holder_did=self.holder,
                                          disclose=SHOW_ALL, nonce=nonce, audience=audience)["presentation"]

    def _verify(self, presentation: str, nonce: str, audience: str) -> dict:
        return self.c.verify(presentation, nonce=nonce, audience=audience)

    def _until(self, *, days: float = 0, seconds: float = 0) -> str:
        return (self.now() + timedelta(days=days, seconds=seconds)).strftime(_TIME_FMT)

    def _save(self, presentation: str, nonce: str, audience: str) -> None:
        if self.save_to is not None:
            self.save_to.write_text(json.dumps({"presentation": presentation, "nonce": nonce, "audience": audience,
                                                "made_at": self.now().isoformat(timespec="seconds")}))


def reverify(client: LiveSethu, saved: Path, *, now: Callable[[], datetime] = lambda: datetime.now(timezone.utc),
             out: Callable[[str], None] = print) -> Result:
    """T11: does Sethu still accept the holder binding of a presentation made hours ago?"""
    data = json.loads(saved.read_text())
    report = client.verify(data["presentation"], nonce=data["nonce"], audience=data["audience"])
    binding = next((c for c in report["checks"] if c["name"] == "holder_binding"), None)
    age = now() - datetime.fromisoformat(data["made_at"])
    ok = bool(binding and binding["passed"])
    evidence = (f"made {age.total_seconds() / 3600:.1f} h ago; holder_binding "
                f"{'passed' if ok else 'failed: ' + str((binding or {}).get('detail'))}; all failed {failed(report)}")
    result = Result("T11", "re-verify a presentation hours later", "holder_binding still passes",
                    "PASS" if ok else "FAIL", evidence)
    out(f"T11  {result.outcome:<4}  {result.test}: {evidence}")
    return result


def table_rows(results: list[Result]) -> list[str]:
    when = datetime.now(IST).strftime("%Y-%m-%d %H:%M")
    return [f"| {when} | {r.probe}: {r.test} | {r.expectation} | {r.outcome} | {r.evidence} |" for r in results]


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Avita Phase 6 live probes against Sethu (P1 only).")
    parser.add_argument("--holder", help="a spare holder DID of our team (never a demo worker's)")
    parser.add_argument("--confirm", action="store_true", help="actually call Sethu; without it, print the plan")
    parser.add_argument("--reverify", action="store_true", help="T11: re-verify the presentation the last run saved")
    parser.add_argument("--disclosure", metavar="CREDENTIAL_ID",
                        help="T12: selective disclosure on a still-valid credential of --holder (no credential spent)")
    args = parser.parse_args(argv)

    if not args.confirm:
        print(PLAN)
        print("\nNothing was sent. Add --confirm to run.")
        return 0
    try:
        settings = load_settings()
    except ConfigError as exc:
        print(f"Config problem: {exc}")
        return 2
    if settings.sethu_mode != "live":
        print("Set SETHU_MODE=live first (export SETHU_MODE=live).")
        return 2
    client = LiveSethu(settings.sethu_base_url, settings.sethu_api_key)

    if args.reverify:
        if not SAVED.is_file():
            print(f"No {SAVED}: run the probes first.")
            return 2
        results = [reverify(client, SAVED)]
    else:
        demo_dids = {POLICE_DID, ROGUE_DID, *WORKER_DIDS.values()}
        if not args.holder or not args.holder.startswith("did:sethu:") or args.holder in demo_dids:
            print("--holder must be a spare did:sethu holder DID of our team, not a demo DID (T3 revokes, T9 re-issues).")
            return 2
        probe = Probe(client, args.holder)
        results = probe.run_disclosure(args.disclosure) if args.disclosure else probe.run()

    print("\nRows for docs/sethu-tests.md (paste these back to Claude):\n")
    print("\n".join(table_rows(results)))
    return 0 if all(r.outcome != "FAIL" for r in results) else 1


if __name__ == "__main__":
    sys.exit(main())
