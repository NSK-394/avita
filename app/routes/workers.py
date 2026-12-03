"""Operator (police / admin) views: workers and cases. Not for the school UI."""
from fastapi import APIRouter, Request

router = APIRouter(tags=["police"])


@router.get("/workers")
def list_workers(request: Request) -> list[dict]:
    return request.app.state.avita.workers()


@router.get("/cases")
def list_cases(request: Request) -> list[dict]:
    return request.app.state.avita.cases()


@router.post("/cases/{case_id}/approve")
def approve_case(case_id: str, request: Request) -> dict:
    """Reviewer approval: applies the case's effect (suspend, reinstate or revoke). FIRs only flag."""
    return request.app.state.avita.approve_case(case_id)
