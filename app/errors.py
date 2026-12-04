"""One error shape for every endpoint, like Sethu's: {"error": {"code", "message"}}.

Sethu's own refusals keep their status and code and add "source": "sethu".
Validation errors list field locations and messages only, never input values.
"""
from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.chain.base import SethuError
from app.service import AppError


def _error(status: int, code: str, message: str, **extra: object) -> JSONResponse:
    return JSONResponse(status_code=status, content={"error": {"code": code, "message": message, **extra}})


def install(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def app_error(_request: Request, exc: AppError) -> JSONResponse:
        extra = {"errors": exc.errors} if exc.errors else {}
        return _error(exc.status, exc.code, exc.message, **extra)

    @app.exception_handler(SethuError)
    async def sethu_error(_request: Request, exc: SethuError) -> JSONResponse:
        # 503 unreachable and 504 timeout are ours (live client); any other 5xx from Sethu becomes 502.
        status = exc.status if 400 <= exc.status < 500 or exc.status in (503, 504) else 502
        return _error(status, exc.code, exc.message or "Sethu refused the request", source="sethu")

    @app.exception_handler(RequestValidationError)
    async def validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        problems = [f"{'.'.join(str(p) for p in e['loc'])}: {e['msg']}" for e in exc.errors()]
        return _error(422, "VALIDATION_FAILED", "the request is invalid", errors=problems)
