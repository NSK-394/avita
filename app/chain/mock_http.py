"""MockSethu behind HTTP: an httpx transport that answers like the live API.

Lets tests drive LiveSethu itself (paths, headers, write spacing, 429 handling,
error mapping) against the mock's logic, without opening a socket.
"""
from __future__ import annotations

import json
import re

import httpx

from app.chain.base import SethuError
from app.chain.mock import MockSethu

_STATUS_ROUTE = re.compile(r"^/v1/credentials/(?P<cid>[^/]+)/(?P<op>suspend|reinstate|revoke)$")
_ISSUER_ROUTE = re.compile(r"^/v1/issuers/(?P<did>[^/]+)/schemas/(?P<sid>[^/]+)$")
_STATUS_LIST_ROUTE = re.compile(r"^/status/(?P<list_id>sl-[0-9a-f-]+)$")


def _answer(status: int, body: dict, headers: dict[str, str] | None = None) -> httpx.Response:
    return httpx.Response(status, json=body, headers=headers)


def _refusal(status: int, code: str, message: str, headers: dict[str, str] | None = None) -> httpx.Response:
    return _answer(status, {"error": {"code": code, "message": message}}, headers)


class MockSethuTransport(httpx.MockTransport):
    """`rate_limit`: one Retry-After value per upcoming request that should answer 429 first."""

    def __init__(self, sethu: MockSethu, *, rate_limit: list[int] | None = None) -> None:
        self.sethu = sethu
        self.requests: list[httpx.Request] = []
        self.rate_limit = list(rate_limit or [])
        super().__init__(self._handle)

    def _handle(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if self.rate_limit:
            wait = str(self.rate_limit.pop(0))
            return _refusal(429, "RATE_LIMITED", f"too many writes; retry in {wait} s", {"Retry-After": wait})
        method, path = request.method, request.url.path
        try:
            if (method, path) == ("POST", "/v1/verify"):  # public: no key needed
                body = json.loads(request.content)
                return _answer(200, self.sethu.verify(body["credential"], nonce=body.get("nonce"),
                                                      audience=body.get("audience")))
            if method == "GET" and _STATUS_LIST_ROUTE.match(path):  # public; a stand-in compact JWS
                return httpx.Response(200, text="eyJhbGciOiJub25lIn0.eyJtb2NrIjp0cnVlfQ.c2ln",
                                      headers={"Content-Type": "application/vc+jwt"})
            if not request.headers.get("Authorization", "").startswith("Bearer "):
                return _refusal(401, "UNAUTHORIZED", "a team API key is required")
            if (method, path) == ("POST", "/v1/credentials"):
                return _answer(201, self.sethu.issue_credential(**json.loads(request.content)))
            if (method, path) == ("POST", "/v1/presentations"):
                return _answer(200, self.sethu.create_presentation(**json.loads(request.content)))
            route = _STATUS_ROUTE.match(path)
            if method == "POST" and route:
                return _answer(200, getattr(self.sethu, route["op"])(route["cid"]))
            issuer = _ISSUER_ROUTE.match(path)
            if method == "GET" and issuer:
                return _answer(200, self.sethu.issuer_status(issuer["did"], issuer["sid"]))
        except SethuError as exc:
            return _refusal(exc.status, exc.code, exc.message)
        return _refusal(404, "NOT_FOUND", f"the mock has no route {method} {path}")
