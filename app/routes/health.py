from fastapi import APIRouter, Request

from app import __version__
from app.db import ping

router = APIRouter()


@router.get("/health")
def health(request: Request) -> dict:
    """App liveness only. Never calls Sethu, in either mode."""
    settings = request.app.state.settings
    db_ok = ping(settings.db_path)
    return {
        "status": "ok" if db_ok else "degraded",
        "sethu_mode": settings.sethu_mode,
        "db": "ok" if db_ok else "error",
        "version": __version__,
    }
