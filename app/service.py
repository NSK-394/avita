"""Avita's logic on top of Sethu: issuing, status changes, the worker's wallet,
the school's checks, case rules, the nightly re-check and the attack demos.

Sethu is a ledger; Avita decides what to trust (judging cue 5):
- only the police issuer DID is trusted, whatever the chain approved;
- schema v1 is refused at or after AVITA_V1_CUTOFF;
- each school challenge (nonce) verifies once;
- the holder DID and the disclosed photo hash must match the worker the school
  is checking. The platform holds every key, so Sethu cannot tell our workers
  apart: the impostor check is Avita's.

A school only ever sees "cleared" or "not_cleared" (validation condition C2).
Reasons are kept for the attack demo and the audit trail, never in a school view.
"""
from __future__ import annotations

import json
import secrets
import sqlite3
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from app.attacks import forge_signature, tamper_disclosure
from app.chain.base import SethuError
from app.chain.calllog import LoggedSethu
from app.chain.ids import POLICE_DID, ROGUE_DID
from app.chain.mock import utc_now
from app.chain.schemas import V1_ID, V2_ID
from app.chain.sdjwt import read_jws, split
from app.config import Settings
from app.db import transaction
from app.seed import reseed_cases

SCHOOL_A = "school:greenfield-public-school"
SCHOOL_B = "school:riverside-school"
TRUSTED_ISSUERS = frozenset({POLICE_DID})
SCHEMA_IDS = {"v1": V1_ID, "v2": V2_ID}
VALIDITY = timedelta(days=365)
STATUS_ACTIONS = ("suspend", "reinstate", "revoke")
ATTACKS = ("edited-claim", "replay", "impostor", "unapproved-issuer", "forged")
SCHOOL_DISCLOSURE = ["role_scope", "photo_sha256"]
_TIME_FMT = "%Y-%m-%dT%H:%M:%SZ"


class AppError(Exception):
    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status, self.code, self.message = status, code, message


@dataclass
class Evaluation:
    reasons: list[str]
    disclosed: dict
    report: dict

    @property
    def cleared(self) -> bool:
        return not self.reasons

    @property
    def result(self) -> str:
        return "cleared" if self.cleared else "not_cleared"


class Avita:
    def __init__(self, settings: Settings, sethu: LoggedSethu, *, clock: Callable[[], datetime] = utc_now) -> None:
        self.settings = settings
        self.sethu = sethu
        self._clock = clock
        self._db = settings.db_path

    # --- operator (police / admin) views ---------------------------------------

    def workers(self) -> list[dict]:
        with transaction(self._db) as conn:
            workers = conn.execute("SELECT * FROM workers ORDER BY worker_ref").fetchall()
            creds = {r["worker_ref"]: r for r in conn.execute("SELECT * FROM credentials WHERE current = 1")}
            last = {r["worker_ref"]: r for r in conn.execute(
                "SELECT v.* FROM verifications v JOIN (SELECT worker_ref, MAX(id) AS id FROM verifications"
                " WHERE kind != 'attack' GROUP BY worker_ref) m ON v.id = m.id")}
        return [
            {
                "worker_ref": w["worker_ref"],
                "display_name": w["display_name"],
                "role_scope": w["role_scope"],
                "did": w["did"],
                "credential": self._credential_view(creds.get(w["worker_ref"])),
                "last_school_check": None if w["worker_ref"] not in last else {
                    k: last[w["worker_ref"]][k] for k in ("kind", "audience", "result", "at")},
            }
            for w in workers
        ]

    def cases(self) -> list[dict]:
        with transaction(self._db) as conn:
            return [dict(r) for r in conn.execute("SELECT * FROM cases ORDER BY case_id")]

    def calls(self, limit: int = 100) -> list[dict]:
        with transaction(self._db) as conn:
            rows = conn.execute("SELECT * FROM sethu_calls ORDER BY id DESC LIMIT ?", (limit,)).fetchall()
        return [{**dict(r), "ok": bool(r["ok"])} for r in rows]

    def disclosed(self) -> list[dict]:
        """What each school holds about each worker after a successful check."""
        with transaction(self._db) as conn:
            rows = conn.execute("SELECT * FROM school_records ORDER BY audience, worker_ref").fetchall()
        return [{"audience": r["audience"], "worker_ref": r["worker_ref"], "disclosed": json.loads(r["disclosed"]),
                 "verified_at": r["verified_at"]} for r in rows]

    # --- police: issue and change status -----------------------------------------

    def issue(self, worker_ref: str, schema_version: str = "v2") -> dict:
        if schema_version not in SCHEMA_IDS:
            raise AppError(400, "BAD_SCHEMA_VERSION", "schema_version must be v1 or v2")
        schema_id = SCHEMA_IDS[schema_version]
        with transaction(self._db) as conn:
            worker = self._worker(conn, worker_ref)
            # Keyed on the revoked credential (mirrors Sethu, survives /reset), not only on case rows
            # that /reset puts back to pending: a reset must never re-open clearance for a convicted worker.
            convicted = conn.execute(
                "SELECT 1 FROM credentials WHERE worker_ref = ? AND revoked = 1"
                " UNION SELECT 1 FROM cases WHERE worker_ref = ? AND effect = 'revoke' AND state = 'applied'",
                (worker_ref, worker_ref)).fetchone()
            # A re-issue (e.g. v1 -> v2) must not hand a suspended worker a fresh, unsuspended credential.
            suspended = conn.execute("SELECT 1 FROM credentials WHERE worker_ref = ? AND suspended = 1 AND revoked = 0",
                                     (worker_ref,)).fetchone()
        if convicted:
            raise AppError(409, "CONVICTED", f"{worker_ref} has a revoked clearance; no new clearance can be issued")
        if suspended:
            raise AppError(409, "SUSPENDED", f"{worker_ref} is suspended; reinstate before issuing a new clearance")
        valid_until = (self._clock() + VALIDITY).strftime(_TIME_FMT)
        cred = self.sethu.issue_credential(issuer_did=POLICE_DID, schema_id=schema_id, holder_did=worker["did"],
                                           claims=self._claims(worker, schema_id), valid_until=valid_until)
        with transaction(self._db) as conn:
            conn.execute("UPDATE credentials SET current = 0 WHERE worker_ref = ?", (worker_ref,))
            conn.execute(
                "INSERT INTO credentials (credential_id, worker_ref, issuer_did, schema_id, token, valid_until, issued_at)"
                " VALUES (?, ?, ?, ?, ?, ?, ?)",
                (cred["credential_id"], worker_ref, cred["issuer_did"], cred["schema_id"], cred["credential"],
                 valid_until, self._now()),
            )
            row = self._current(conn, worker_ref)
        return {"worker_ref": worker_ref, "credential": self._credential_view(row)}

    def change_status(self, worker_ref: str, action: str) -> dict:
        if action not in STATUS_ACTIONS:
            raise AppError(400, "BAD_ACTION", "action must be suspend, reinstate or revoke")
        # The police act on the person: every live credential the worker holds changes, because a
        # school may still keep a presentation of an older one (e.g. v1 after a v2 re-issue).
        # The current credential goes first, so its errors (409 after revoke) surface unchanged.
        still_needs = {"suspend": " AND suspended = 0", "reinstate": " AND suspended = 1", "revoke": ""}[action]
        with transaction(self._db) as conn:
            self._worker(conn, worker_ref)
            current = self._current(conn, worker_ref)["credential_id"]
            older = [r["credential_id"] for r in conn.execute(
                "SELECT credential_id FROM credentials WHERE worker_ref = ? AND current = 0 AND revoked = 0" + still_needs,
                (worker_ref,))]
        for credential_id in (current, *older):
            status = getattr(self.sethu, action)(credential_id)
            with transaction(self._db) as conn:
                conn.execute("UPDATE credentials SET revoked = ?, suspended = ? WHERE credential_id = ?",
                             (int(status["revoked"]), int(status["suspended"]), credential_id))
        with transaction(self._db) as conn:
            row = self._current(conn, worker_ref)
        return {"worker_ref": worker_ref, "action": action, "credential": self._credential_view(row)}

    def approve_case(self, case_id: str) -> dict:
        with transaction(self._db) as conn:
            case = conn.execute("SELECT * FROM cases WHERE case_id = ?", (case_id,)).fetchone()
        if case is None:
            raise AppError(404, "CASE_NOT_FOUND", f"no case {case_id}")
        if case["effect"] == "flag":
            raise AppError(409, "FLAG_ONLY", "an FIR only flags the worker for review; it never changes the clearance")
        if case["state"] == "applied":
            raise AppError(409, "ALREADY_APPLIED", f"case {case_id} was already approved")
        change = self.change_status(case["worker_ref"], case["effect"])
        with transaction(self._db) as conn:
            conn.execute("UPDATE cases SET state = 'applied', decided_at = ? WHERE case_id = ?", (self._now(), case_id))
            case = conn.execute("SELECT * FROM cases WHERE case_id = ?", (case_id,)).fetchone()
        return {"case": dict(case), "credential": change["credential"]}

    # --- worker wallet ----------------------------------------------------------

    def present(self, worker_ref: str, audience: str, disclose: Iterable[str], nonce: str | None = None,
                *, credential_of: str | None = None) -> dict:
        """credential_of: present someone else's credential (impostor demo only, not in the API)."""
        owner = credential_of or worker_ref
        with transaction(self._db) as conn:
            self._worker(conn, worker_ref)
            subject_did = self._worker(conn, owner)["did"]
            credential_id = self._current(conn, owner)["credential_id"]
        nonce = nonce or self.challenge(audience)["nonce"]
        disclose = list(disclose)
        p = self.sethu.create_presentation(credential_id=credential_id, holder_did=subject_did, disclose=disclose,
                                           nonce=nonce, audience=audience)
        return {"worker_ref": worker_ref, "audience": audience, "nonce": nonce, "disclose": disclose,
                "format": p["format"], "presentation": p["presentation"]}

    # --- school -------------------------------------------------------------------

    def challenge(self, audience: str) -> dict:
        nonce = secrets.token_urlsafe(18)
        with transaction(self._db) as conn:
            conn.execute("INSERT INTO challenges (nonce, audience, created_at) VALUES (?, ?, ?)",
                         (nonce, audience, self._now()))
        return {"audience": audience, "nonce": nonce}

    def verify(self, presentation: str, audience: str, nonce: str, worker_ref: str) -> dict:
        with transaction(self._db) as conn:
            self._worker(conn, worker_ref)
        ev = self._evaluate(presentation, audience, nonce, worker_ref, consume=True)
        verification_id = self._record("onboarding", audience, worker_ref, ev)
        if ev.cleared:
            with transaction(self._db) as conn:
                conn.execute(
                    "INSERT OR REPLACE INTO school_records (audience, worker_ref, presentation, nonce, disclosed, verified_at)"
                    " VALUES (?, ?, ?, ?, ?, ?)",
                    (audience, worker_ref, presentation, nonce, json.dumps(ev.disclosed), self._now()),
                )
        return {
            "verification_id": verification_id,
            "worker_ref": worker_ref,
            "audience": audience,
            "result": ev.result,
            "disclosed": ev.disclosed if ev.cleared else {},
            "valid_until": _valid_until(presentation) if ev.cleared else None,
            "checked_at": self._now(),
        }

    def nightly_check(self) -> dict:
        """Re-verify every presentation a school keeps, against the chain as it is now."""
        with transaction(self._db) as conn:
            records = conn.execute("SELECT * FROM school_records ORDER BY audience, worker_ref").fetchall()
        results = []
        for r in records:
            ev = self._evaluate(r["presentation"], r["audience"], r["nonce"], r["worker_ref"], consume=False)
            self._record("nightly", r["audience"], r["worker_ref"], ev)
            results.append({"audience": r["audience"], "worker_ref": r["worker_ref"], "result": ev.result})
        return {"checked_at": self._now(), "checked": len(results), "results": results}

    # --- attack demos (each must end rejected) -------------------------------------

    def run_attack(self, name: str) -> dict:
        runners = {
            "edited-claim": self._attack_edited_claim,
            "replay": self._attack_replay,
            "impostor": self._attack_impostor,
            "unapproved-issuer": self._attack_unapproved_issuer,
            "forged": self._attack_forged,
        }
        if name not in runners:
            raise AppError(404, "UNKNOWN_ATTACK", f"attacks are: {', '.join(ATTACKS)}")
        return runners[name]()

    def _attack_edited_claim(self) -> dict:
        p = self.present("W-02", SCHOOL_A, SCHOOL_DISCLOSURE)
        edited = tamper_disclosure(p["presentation"], "role_scope", "school_transport")
        ev = self._evaluate(edited, SCHOOL_A, p["nonce"], "W-02", consume=True)
        return self._verdict("edited-claim", "W-02, a teacher, edits the disclosed role_scope to school_transport "
                             "to pass as a cleared van driver.", SCHOOL_A, "W-02", ev)

    def _attack_replay(self) -> dict:
        p = self.present("W-01", SCHOOL_A, SCHOOL_DISCLOSURE)
        nonce_b = self.challenge(SCHOOL_B)["nonce"]
        ev = self._evaluate(p["presentation"], SCHOOL_B, nonce_b, "W-01", consume=True)
        return self._verdict("replay", "A presentation W-01 made for Greenfield is replayed at Riverside "
                             "against Riverside's own fresh challenge.", SCHOOL_B, "W-01", ev)

    def _attack_impostor(self) -> dict:
        p = self.present("W-03", SCHOOL_A, SCHOOL_DISCLOSURE, credential_of="W-01")
        ev = self._evaluate(p["presentation"], SCHOOL_A, p["nonce"], "W-03", consume=True)
        return self._verdict("impostor", "W-03 comes to the gate with colleague W-01's clearance. The platform holds "
                             "every key, so Sethu cannot tell them apart; Avita can.", SCHOOL_A, "W-03", ev)

    def _attack_unapproved_issuer(self) -> dict:
        what = ("A DID that is not the police unit issues W-02 a clearance. If the chain approved that DID for the "
                "schema, Sethu accepts it; Avita's police allow-list does not.")
        with transaction(self._db) as conn:
            worker = self._worker(conn, "W-02")
        try:
            cred = self.sethu.issue_credential(
                issuer_did=ROGUE_DID, schema_id=V1_ID, holder_did=worker["did"], claims=self._claims(worker, V1_ID),
                valid_until=(self._clock() + VALIDITY).strftime(_TIME_FMT))
        except SethuError as exc:
            if exc.code != "ISSUER_NOT_APPROVED":
                raise
            return self._verdict("unapproved-issuer", what, SCHOOL_A, "W-02", refused=exc)
        nonce = self.challenge(SCHOOL_A)["nonce"]
        p = self.sethu.create_presentation(credential_id=cred["credential_id"], holder_did=worker["did"],
                                           disclose=SCHOOL_DISCLOSURE, nonce=nonce, audience=SCHOOL_A)
        ev = self._evaluate(p["presentation"], SCHOOL_A, nonce, "W-02", consume=True)
        return self._verdict("unapproved-issuer", what, SCHOOL_A, "W-02", ev)

    def _attack_forged(self) -> dict:
        p = self.present("W-02", SCHOOL_A, SCHOOL_DISCLOSURE)
        forged = forge_signature(p["presentation"], validUntil="2036-12-31T23:59:59Z")
        ev = self._evaluate(forged, SCHOOL_A, p["nonce"], "W-02", consume=True)
        return self._verdict("forged", "W-02's clearance is extended to 2036 and re-signed with a key that is not "
                             "the police unit's.", SCHOOL_A, "W-02", ev)

    def _verdict(self, attack: str, what: str, audience: str, worker_ref: str, ev: Evaluation | None = None,
                 *, refused: SethuError | None = None) -> dict:
        if refused is not None:
            reasons, stage = [f"sethu:{refused.code}"], "issuance"
        else:
            reasons, stage = ev.reasons, "verification"
            self._record("attack", audience, worker_ref, ev)
        return {
            "attack": attack,
            "what": what,
            "rejected": bool(reasons),
            "rejected_by": sorted({r.split(":", 1)[0] for r in reasons}),
            "stage": stage,
            "reasons": reasons,
            "school_view": "not_cleared" if reasons else "cleared",
        }

    # --- demo housekeeping ---------------------------------------------------------

    def reset(self) -> dict:
        with transaction(self._db) as conn:
            for table in ("challenges", "school_records", "verifications", "sethu_calls"):
                conn.execute(f"DELETE FROM {table}")
            reseed_cases(conn)
        return {
            "cleared": ["challenges", "school_records", "verifications", "sethu_calls", "cases (back to seed)"],
            "kept": ["workers", "credentials: Sethu state is never undone, so a revoked credential stays revoked"],
        }

    def forget_mirrored_state(self) -> None:
        """Mock mode only: a restarted mock Sethu has no credentials, so the demo starts fresh."""
        with transaction(self._db) as conn:
            for table in ("credentials", "challenges", "school_records", "verifications", "sethu_calls"):
                conn.execute(f"DELETE FROM {table}")
            reseed_cases(conn)

    # --- internals ------------------------------------------------------------------

    def _evaluate(self, presentation: str, audience: str, nonce: str, worker_ref: str, *, consume: bool) -> Evaluation:
        reasons = self._use_challenge(audience, nonce) if consume else []
        report = self.sethu.verify(presentation, nonce=nonce, audience=audience)
        reasons += [f"sethu:{c['name']}" for c in report["checks"] if not c["passed"]]
        if not report.get("valid") and not any(r.startswith("sethu:") for r in reasons):
            reasons.append("sethu:invalid")  # never trust a report Sethu itself calls invalid
        claims = {k: v for k, v in (report.get("claims") or {}).items() if k != "id"}

        if report.get("issuer") not in TRUSTED_ISSUERS:
            reasons.append("avita:issuer_not_trusted")
        schema_id = report.get("schema_id")
        cutoff = self.settings.v1_cutoff
        if schema_id not in SCHEMA_IDS.values():
            reasons.append("avita:unknown_schema")
        elif schema_id == V1_ID and cutoff is not None and self._clock() >= cutoff:
            reasons.append("avita:schema_v1_after_cutoff")
        if claims.get("cleared_child_facing") is not True:
            reasons.append("avita:not_a_clearance")
        with transaction(self._db) as conn:
            worker = self._worker(conn, worker_ref)
        if report.get("holder") != worker["did"]:
            reasons.append("avita:holder_mismatch")
        if "photo_sha256" not in claims:
            reasons.append("avita:photo_not_disclosed")
        elif claims["photo_sha256"] != worker["photo_sha256"]:
            reasons.append("avita:photo_mismatch")
        return Evaluation(reasons, claims, report)

    def _use_challenge(self, audience: str, nonce: str) -> list[str]:
        """Spend a school's nonce. Atomic: two checks racing on one nonce cannot both pass."""
        with transaction(self._db) as conn:
            spent = conn.execute(
                "UPDATE challenges SET used_at = ? WHERE nonce = ? AND audience = ? AND used_at IS NULL",
                (self._now(), nonce, audience)).rowcount
            if spent == 1:
                return []
            row = conn.execute("SELECT audience FROM challenges WHERE nonce = ?", (nonce,)).fetchone()
        return ["avita:unknown_challenge"] if row is None or row["audience"] != audience else ["avita:challenge_reused"]

    def _record(self, kind: str, audience: str, worker_ref: str, ev: Evaluation) -> int:
        with transaction(self._db) as conn:
            return conn.execute(
                "INSERT INTO verifications (at, kind, audience, worker_ref, result, reasons, disclosed)"
                " VALUES (?, ?, ?, ?, ?, ?, ?)",
                (self._now(), kind, audience, worker_ref, ev.result, json.dumps(ev.reasons),
                 json.dumps(ev.disclosed if ev.cleared else {})),
            ).lastrowid

    def _credential_view(self, row: sqlite3.Row | None) -> dict | None:
        if row is None:
            return None
        return {k: row[k] for k in ("credential_id", "schema_id", "issuer_did", "issued_at", "valid_until")} | {
            "status": self._status_label(row)}

    def _status_label(self, row: sqlite3.Row) -> str:
        if row["revoked"]:
            return "revoked"
        if row["suspended"]:
            return "suspended"
        expires = datetime.strptime(row["valid_until"], _TIME_FMT).replace(tzinfo=timezone.utc)
        return "expired" if self._clock() >= expires else "active"

    @staticmethod
    def _claims(worker: sqlite3.Row, schema_id: str) -> dict:
        claims = {
            "cleared_child_facing": True,
            "role_scope": worker["role_scope"],
            "age_18_plus": bool(worker["age_18_plus"]),
            "photo_sha256": worker["photo_sha256"],
        }
        if schema_id == V2_ID:
            claims["national_registry_checked"] = True
        return claims

    @staticmethod
    def _worker(conn: sqlite3.Connection, worker_ref: str) -> sqlite3.Row:
        row = conn.execute("SELECT * FROM workers WHERE worker_ref = ?", (worker_ref,)).fetchone()
        if row is None:
            raise AppError(404, "WORKER_NOT_FOUND", f"no worker {worker_ref}")
        return row

    @staticmethod
    def _current(conn: sqlite3.Connection, worker_ref: str) -> sqlite3.Row:
        row = conn.execute("SELECT * FROM credentials WHERE worker_ref = ? AND current = 1", (worker_ref,)).fetchone()
        if row is None:
            raise AppError(409, "NO_CREDENTIAL", f"{worker_ref} has no credential yet: issue one first")
        return row

    def _now(self) -> str:
        return self._clock().isoformat(timespec="seconds")


def _valid_until(presentation: str) -> str | None:
    """validUntil from the issuer-signed payload (always visible to a verifier)."""
    try:
        return read_jws(split(presentation).jws)[1].get("validUntil")
    except (ValueError, TypeError):
        return None
