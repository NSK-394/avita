"""LoggedSethu: every Sethu call the app makes goes through here.

- One row per call in `sethu_calls` (op, method, path, HTTP status, error code,
  a short summary, duration). Never claim values, tokens or keys: `ref` is a
  public credential ID, `summary` names failed checks only.
- Before issuing, claim names are checked against the registered schemas, so a
  PII field can never reach Sethu even through a coding mistake.
"""
from __future__ import annotations

import time
from collections.abc import Callable
from datetime import datetime, timezone
from typing import Any

from app.chain.base import SethuClient, SethuError
from app.chain.schemas import ALLOWED_CLAIMS
from app.db import DbPath, transaction


class ClaimNotAllowed(ValueError):
    """A claim name outside the registered schemas: refused before any call."""


def _verify_summary(report: dict) -> str:
    failed = [c["name"] for c in report.get("checks", []) if not c.get("passed")]
    return "valid" if report.get("valid") else "failed: " + ",".join(failed)


class LoggedSethu:
    def __init__(self, inner: SethuClient, db_path: DbPath) -> None:
        self.inner = inner
        self.mode = inner.mode
        self._db_path = db_path

    def issue_credential(self, **kwargs: Any) -> dict:
        unknown = sorted(set(kwargs["claims"]) - ALLOWED_CLAIMS)
        if unknown:
            raise ClaimNotAllowed(f"refused before sending: claim(s) not in the registered schemas: {', '.join(unknown)}")
        return self._call("issue_credential", "POST", "/v1/credentials", 201,
                          lambda: self.inner.issue_credential(**kwargs),
                          ref=lambda r: r["credential_id"])

    def create_presentation(self, **kwargs: Any) -> dict:
        return self._call("create_presentation", "POST", "/v1/presentations", 200,
                          lambda: self.inner.create_presentation(**kwargs),
                          ref=lambda _r: kwargs["credential_id"])

    def verify(self, credential: str, *, nonce: str | None = None, audience: str | None = None) -> dict:
        return self._call("verify", "POST", "/v1/verify", 200,
                          lambda: self.inner.verify(credential, nonce=nonce, audience=audience),
                          ref=lambda r: r.get("credential_id"), summary=_verify_summary)

    def suspend(self, credential_id: str) -> dict:
        return self._status_call("suspend", credential_id)

    def reinstate(self, credential_id: str) -> dict:
        return self._status_call("reinstate", credential_id)

    def revoke(self, credential_id: str) -> dict:
        return self._status_call("revoke", credential_id)

    def _status_call(self, op: str, credential_id: str) -> dict:
        return self._call(op, "POST", f"/v1/credentials/{credential_id}/{op}", 200,
                          lambda: getattr(self.inner, op)(credential_id),
                          ref=lambda _r: credential_id,
                          summary=lambda s: f"revoked={s['revoked']} suspended={s['suspended']}")

    def _call(
        self,
        op: str,
        method: str,
        path: str,
        ok_status: int,
        fn: Callable[[], dict],
        *,
        ref: Callable[[dict], str | None],
        summary: Callable[[dict], str] | None = None,
    ) -> dict:
        started = time.perf_counter()
        try:
            result = fn()
        except SethuError as exc:
            self._log(op, method, path, exc.status, False, exc.code, exc.code, None, started)
            raise
        except Exception as exc:  # network or bug: logged, then re-raised unchanged
            self._log(op, method, path, 0, False, type(exc).__name__, None, None, started)
            raise
        self._log(op, method, path, ok_status, True, None, summary(result) if summary else "ok", ref(result), started)
        return result

    def _log(self, op: str, method: str, path: str, status: int, ok: bool, code: str | None,
             summary: str | None, ref: str | None, started: float) -> None:
        with transaction(self._db_path) as conn:
            conn.execute(
                "INSERT INTO sethu_calls (at, mode, op, method, path, http_status, ok, error_code, summary, ref, duration_ms)"
                " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (datetime.now(timezone.utc).isoformat(timespec="seconds"), self.mode, op, method, path, status,
                 int(ok), code, summary, ref, round((time.perf_counter() - started) * 1000)),
            )
