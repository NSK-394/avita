"""Demo panel for judges: attacks, the Sethu call log, and reset."""
from fastapi import APIRouter, Query, Request

router = APIRouter(tags=["demo"])


@router.post("/attacks/{name}")
def run_attack(name: str, request: Request) -> dict:
    return request.app.state.avita.run_attack(name)


@router.get("/calls")
def calls(request: Request, limit: int = Query(default=100, ge=1, le=500)) -> list[dict]:
    return request.app.state.avita.calls(limit)


@router.post("/reset")
def reset(request: Request) -> dict:
    """App state only. Never touches Sethu: a revoked credential stays revoked."""
    return request.app.state.avita.reset()
