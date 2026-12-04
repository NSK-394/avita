"""FastAPI entry point.

Run:  .venv/Scripts/python -m uvicorn app.main:create_app --factory --reload

There is deliberately no module-level `app`: importing this module (as the
tests do) must not read .env or touch the database.
"""
from collections.abc import Callable
from datetime import datetime

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__, errors
from app.chain.base import SethuClient
from app.chain.factory import make_sethu
from app.chain.mock import utc_now
from app.config import Settings, load_settings
from app.db import claim_mode, init_db
from app.routes import demo, flow, health, requests, workers
from app.seed import seed
from app.service import Avita


def create_app(settings: Settings | None = None, *, clock: Callable[[], datetime] = utc_now,
               sethu: SethuClient | None = None) -> FastAPI:
    """`sethu`: tests inject a client (e.g. LiveSethu on a mock transport); else SETHU_MODE picks one."""
    settings = settings or load_settings()
    init_db(settings.db_path)
    claim_mode(settings.db_path, settings.sethu_mode)  # a mock start must never wipe a live wallet
    seed(settings.db_path)
    avita = Avita(settings, make_sethu(settings, clock=clock, inner=sethu), clock=clock)
    if settings.sethu_mode == "mock":
        avita.forget_mirrored_state()  # a fresh process means a fresh mock Sethu

    app = FastAPI(title="Avita API", version=__version__)
    app.state.settings = settings
    app.state.avita = avita
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type", "X-Avita-Role"],
    )
    allowed = frozenset(settings.cors_origins)

    @app.middleware("http")
    async def refuse_foreign_pages(request: Request, call_next):
        # CORS only hides answers; a body-less cross-site POST (e.g. /status/W-01/revoke) would still run.
        # Browsers always send Origin on cross-site POSTs; curl and tests send none.
        origin = request.headers.get("origin")
        if request.method == "POST" and origin is not None and origin.rstrip("/") not in allowed:
            return JSONResponse(status_code=403, content={"error": {
                "code": "ORIGIN_NOT_ALLOWED", "message": "POST from a page this server does not trust"}})
        return await call_next(request)

    errors.install(app)
    for module in (health, workers, flow, requests, demo):
        app.include_router(module.router)
    return app
