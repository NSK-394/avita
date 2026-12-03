"""FastAPI entry point.

Run:  .venv/Scripts/python -m uvicorn app.main:create_app --factory --reload

There is deliberately no module-level `app`: importing this module (as the
tests do) must not read .env or touch the database.
"""
from fastapi import FastAPI

from app import __version__
from app.config import Settings, load_settings
from app.db import init_db
from app.routes import health


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    init_db(settings.db_path)

    app = FastAPI(title="Avita API", version=__version__)
    app.state.settings = settings
    app.include_router(health.router)
    return app
