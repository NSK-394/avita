"""Consent requests: a school asks to see a worker's clearance, the worker decides what to show.

Sethu has no verifier-initiated request API, so a request is an Avita object (see service.py).
Also the worker's wallet view.
"""
from typing import Annotated

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from app.routes.flow import Disclosable
from app.service import DEFAULT_REQUESTED

router = APIRouter()

Claim = Annotated[str, Field(max_length=64)]


class RequestBody(BaseModel):
    school_id: str = Field(min_length=1, max_length=64)
    worker_ref: str
    requested_claims: list[Disclosable] = Field(default_factory=lambda: list(DEFAULT_REQUESTED), min_length=1)


class ApproveBody(BaseModel):
    worker_ref: str
    disclose: list[Claim]


class DeclineBody(BaseModel):
    worker_ref: str


class SchoolVerifyBody(BaseModel):
    school_id: str = Field(min_length=1, max_length=64)


@router.post("/requests", status_code=201, tags=["school"])
def create_request(body: RequestBody, request: Request) -> dict:
    return request.app.state.avita.create_request(body.school_id, body.worker_ref, body.requested_claims)


@router.get("/requests", tags=["school", "worker"])
def list_requests(request: Request, worker: str | None = None, school: str | None = None) -> list[dict]:
    """Exactly one of `worker` (that worker's inbox) or `school` (that school's requests)."""
    return request.app.state.avita.requests_for(worker, school)


@router.post("/requests/{request_id}/approve", tags=["worker"])
def approve_request(request_id: int, body: ApproveBody, request: Request) -> dict:
    return request.app.state.avita.approve_request(request_id, body.worker_ref, body.disclose)


@router.post("/requests/{request_id}/decline", tags=["worker"])
def decline_request(request_id: int, body: DeclineBody, request: Request) -> dict:
    return request.app.state.avita.decline_request(request_id, body.worker_ref)


@router.post("/requests/{request_id}/verify", tags=["school"])
def verify_request(request_id: int, body: SchoolVerifyBody, request: Request) -> dict:
    return request.app.state.avita.verify_request(request_id, body.school_id)


@router.get("/wallet/{worker_ref}", tags=["worker"])
def wallet(worker_ref: str, request: Request) -> dict:
    return request.app.state.avita.wallet(worker_ref)
