"""Issuer -> holder -> verifier flow: issue, status, challenge, present, verify, nightly."""
from typing import Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

router = APIRouter()

Audience = Field(min_length=1, max_length=512)
Disclosable = Literal["role_scope", "age_18_plus", "photo_sha256"]


class IssueBody(BaseModel):
    worker_ref: str
    schema_version: Literal["v1", "v2"] = "v2"


class ChallengeBody(BaseModel):
    audience: str = Audience


class PresentBody(BaseModel):
    worker_ref: str
    audience: str = Audience
    disclose: list[Disclosable] = []
    nonce: str | None = Field(default=None, min_length=1, max_length=512)


class VerifyBody(BaseModel):
    presentation: str = Field(min_length=1)
    audience: str = Audience
    nonce: str = Field(min_length=1, max_length=512)
    worker_ref: str


@router.post("/credentials/issue", status_code=201, tags=["police"])
def issue(body: IssueBody, request: Request) -> dict:
    return request.app.state.avita.issue(body.worker_ref, body.schema_version)


@router.post("/status/{worker_ref}/{action}", tags=["police"])
def change_status(worker_ref: str, action: Literal["suspend", "reinstate", "revoke"], request: Request) -> dict:
    return request.app.state.avita.change_status(worker_ref, action)


@router.post("/challenges", status_code=201, tags=["school"])
def challenge(body: ChallengeBody, request: Request) -> dict:
    return request.app.state.avita.challenge(body.audience)


@router.post("/presentations", status_code=201, tags=["worker"])
def present(body: PresentBody, request: Request) -> dict:
    return request.app.state.avita.present(body.worker_ref, body.audience, body.disclose, body.nonce)


@router.post("/verify", tags=["school"])
def verify(body: VerifyBody, request: Request) -> dict:
    return request.app.state.avita.verify(body.presentation, body.audience, body.nonce, body.worker_ref)


@router.post("/nightly-check", tags=["school"])
def nightly_check(request: Request) -> dict:
    return request.app.state.avita.nightly_check()


@router.get("/disclosed", tags=["school"])
def disclosed(request: Request) -> list[dict]:
    return request.app.state.avita.disclosed()
