"""Consent requests: a school asks to see a worker's clearance, the worker decides what to show.

Sethu has no verifier-initiated request API, so a request is an Avita object (see service.py).
Also the worker's wallet view and the police's issue-after-PCC.
"""
from typing import Annotated, Literal

from fastapi import APIRouter, Request
from fastapi.routing import APIRoute
from pydantic import BaseModel, Field

from app.routes.flow import Disclosable
from app.service import DEFAULT_REQUESTED, AppError


def require_police(role: str | None) -> None:
    """Demo-level role gate, not authentication: anyone can send this header."""
    if (role or "").strip().lower() != "police":
        raise AppError(403, "NOT_POLICE", "this action is for the police unit: send the X-Avita-Role: police header")


class PoliceRoute(APIRoute):
    """Checks the role header before FastAPI reads the body, so not even a malformed body gets past it."""

    def get_route_handler(self):
        handler = super().get_route_handler()

        async def guarded(request: Request):
            require_police(request.headers.get("x-avita-role"))
            return await handler(request)

        return guarded


router = APIRouter()
police = APIRouter(route_class=PoliceRoute)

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


class PccIssueBody(BaseModel):
    worker_ref: str
    pcc_reference: str = Field(min_length=1, max_length=64)
    schema_version: Literal["v1", "v2"] = "v2"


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


@police.post("/credentials/issue-after-pcc", status_code=201, tags=["police"])
def issue_after_pcc(body: PccIssueBody, request: Request) -> dict:
    """A revoked worker with a (synthetic) PCC gets a NEW credential; the revoked one stays revoked."""
    return request.app.state.avita.issue_after_pcc(body.worker_ref, body.pcc_reference, body.schema_version)


router.include_router(police)
