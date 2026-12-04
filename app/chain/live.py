"""Live Sethu client (Phase 7): the real HTTP calls behind SethuClient.

Run by P1 only (SETHU_MODE=live). Tests drive this exact code through
httpx.MockTransport (app/chain/mock_http.py) and never open a socket.

Rules, from the spec (openapi.yaml v0.1.0) and our live runs (docs/sethu-tests.md):
- Writes (issue, suspend, reinstate, revoke) leave at least WRITE_GAP_S between
  them, across threads. A quick burst of writes got 429 on the 5th.
- 429 RATE_LIMITED: the spec says nothing was done, so wait Retry-After and send
  ONCE more. A second 429, or a wait over MAX_WAIT_S, is raised. Nothing else is
  ever retried: a timed-out issue may already have issued.
- TLS trusts certifi's CA bundle, never SSL_CERT_FILE (conda points it at a
  missing file on P1's machine).
- The API key goes only into the Authorization header of team operations. It is
  never logged, never put in an error message and never shown by repr. Public
  routes (verify, status lists) are called without it.
"""
from __future__ import annotations

import ssl
import threading
import time
from collections.abc import Callable
from typing import Any
from urllib.parse import quote

import certifi
import httpx

from app.chain.base import SethuError

WRITE_GAP_S = 5.0
MAX_WAIT_S = 30  # a longer Retry-After is reported, not slept through
TIMEOUT_S = 25.0  # Sethu gives up on the chain after 10 s; leave room for its answer


def tls_context() -> ssl.SSLContext:
    """A verifying TLS context from certifi's bundle. With `cafile` given, SSL_CERT_FILE is not read."""
    return ssl.create_default_context(cafile=certifi.where())


def _segment(value: str) -> str:
    """One URL path segment: a '/' inside an ID can never reach another route."""
    return quote(value, safe=":")


class LiveSethu:
    mode = "live"

    def __init__(
        self,
        base_url: str,
        api_key: str,
        *,
        transport: httpx.BaseTransport | None = None,
        sleep: Callable[[float], None] = time.sleep,
        monotonic: Callable[[], float] = time.monotonic,
        write_gap: float = WRITE_GAP_S,
    ) -> None:
        if not api_key:
            raise ValueError("the live Sethu client needs SETHU_API_KEY")
        if not api_key.isascii() or not api_key.isprintable() or any(c.isspace() for c in api_key):
            # h11 quotes a whole illegal header value in its error text, so a malformed key is refused here, unechoed.
            raise ValueError("SETHU_API_KEY must be printable ASCII without spaces")
        if not base_url.lower().startswith("https://"):
            raise ValueError("the live Sethu client needs an https:// base URL, so the key never travels in clear text")
        self._http = httpx.Client(base_url=base_url, timeout=TIMEOUT_S, verify=tls_context(), transport=transport,
                                  follow_redirects=False, headers={"Accept": "application/json"})
        self._team_headers = {"Authorization": "Bearer " + api_key}
        self._sleep = sleep
        self._monotonic = monotonic
        self._write_gap = write_gap
        self._write_lock = threading.Lock()
        self._last_write: float | None = None

    def __repr__(self) -> str:
        return f"LiveSethu({self._http.base_url})"

    # --- SethuClient ------------------------------------------------------------------

    def issue_credential(
        self, *, issuer_did: str, schema_id: str, holder_did: str, claims: dict[str, Any], valid_until: str
    ) -> dict:
        body = {"issuer_did": issuer_did, "schema_id": schema_id, "holder_did": holder_did,
                "claims": claims, "valid_until": valid_until}
        return self._json("POST", "/v1/credentials", body=body, write=True, expect=201)

    def create_presentation(
        self, *, credential_id: str, holder_did: str, disclose: list[str], nonce: str, audience: str
    ) -> dict:
        body = {"credential_id": credential_id, "holder_did": holder_did, "disclose": list(disclose),
                "nonce": nonce, "audience": audience}
        return self._json("POST", "/v1/presentations", body=body)

    def verify(self, credential: str, *, nonce: str | None = None, audience: str | None = None) -> dict:
        body: dict[str, str] = {"credential": credential}
        if nonce is not None:
            body["nonce"] = nonce
        if audience is not None:
            body["audience"] = audience
        return self._json("POST", "/v1/verify", body=body, team=False)

    def suspend(self, credential_id: str) -> dict:
        return self._json("POST", f"/v1/credentials/{_segment(credential_id)}/suspend", write=True)

    def reinstate(self, credential_id: str) -> dict:
        return self._json("POST", f"/v1/credentials/{_segment(credential_id)}/reinstate", write=True)

    def revoke(self, credential_id: str) -> dict:
        return self._json("POST", f"/v1/credentials/{_segment(credential_id)}/revoke", write=True)

    # --- read-only extras (live probes) ---------------------------------------------------

    def issuer_status(self, issuer_did: str, schema_id: str) -> dict:
        return self._json("GET", f"/v1/issuers/{_segment(issuer_did)}/schemas/{_segment(schema_id)}")

    def credential_status(self, credential_id: str) -> dict:
        return self._json("GET", f"/v1/credentials/{_segment(credential_id)}/status")

    def status_list(self, list_id: str) -> str:
        """The public Bitstring Status List credential (a compact JWS), fetched without the key."""
        return self._send("GET", f"/status/{_segment(list_id)}", body=None, team=False, write=False, expect=200).text

    def close(self) -> None:
        self._http.close()

    # --- transport ---------------------------------------------------------------------

    def _json(self, method: str, path: str, *, body: dict | None = None, team: bool = True,
              write: bool = False, expect: int = 200) -> dict:
        response = self._send(method, path, body=body, team=team, write=write, expect=expect)
        try:
            data = response.json()
        except ValueError:
            data = None
        if not isinstance(data, dict):
            raise SethuError(502, "BAD_RESPONSE", f"{method} {path} answered {response.status_code} without a JSON object")
        return data

    def _send(self, method: str, path: str, *, body: dict | None, team: bool, write: bool,
              expect: int) -> httpx.Response:
        for attempt in (1, 2):  # the second pass only ever follows a 429 (nothing was done)
            if write:
                self._space_write()
            try:
                response = self._http.request(method, path, json=body,
                                              headers=self._team_headers if team else None)
            except httpx.TimeoutException:
                hint = "it may still have gone through, so check before repeating it" if write else "try again"
                raise SethuError(504, "SETHU_TIMEOUT", f"{method} {path}: no answer in {TIMEOUT_S:.0f} s; {hint}") from None
            except httpx.HTTPError as exc:
                text = self._scrub(str(exc))[:160]
                raise SethuError(503, "SETHU_UNREACHABLE", f"{method} {path}: {type(exc).__name__}: {text}") from None
            if response.status_code == expect:
                return response
            wait = _retry_after(response) if response.status_code == 429 else None
            if attempt == 1 and wait is not None and wait <= MAX_WAIT_S:
                self._sleep(wait)
                continue
            raise _error(response)
        raise AssertionError("unreachable")

    def _scrub(self, text: str) -> str:
        """Belt and braces: a library error that quotes the Authorization header must not carry the key out."""
        return text.replace(self._team_headers["Authorization"].removeprefix("Bearer "), "***")

    def _space_write(self) -> None:
        with self._write_lock:  # held while waiting, so concurrent writes queue up
            if self._last_write is not None:
                wait = self._last_write + self._write_gap - self._monotonic()
                if wait > 0:
                    self._sleep(wait)
            self._last_write = self._monotonic()


def _retry_after(response: httpx.Response) -> int | None:
    try:
        return max(1, int(response.headers.get("Retry-After", "")))
    except ValueError:
        return None  # no usable header: report the 429 rather than guess


def _error(response: httpx.Response) -> SethuError:
    code, message = f"HTTP_{response.status_code}", ""
    try:
        detail = response.json().get("error")
    except (ValueError, AttributeError):
        detail = None
    if isinstance(detail, dict):
        code = str(detail.get("code") or code)
        message = str(detail.get("message") or "")
        problems = detail.get("errors")
        if isinstance(problems, list) and problems:
            message += " (" + "; ".join(str(p) for p in problems[:5]) + ")"
    if response.status_code == 429:
        message += f" [Retry-After {response.headers.get('Retry-After', '?')} s]"
    return SethuError(response.status_code, code, message.strip()[:300])
