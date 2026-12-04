"""Picks the Sethu client for SETHU_MODE. Every client is wrapped in LoggedSethu."""
from __future__ import annotations

from collections.abc import Callable
from datetime import datetime

from app.chain.base import SethuClient
from app.chain.calllog import LoggedSethu
from app.chain.live import LiveSethu
from app.chain.mock import avita_mock, utc_now
from app.config import Settings


def make_sethu(settings: Settings, *, clock: Callable[[], datetime] = utc_now,
               inner: SethuClient | None = None) -> LoggedSethu:
    """`inner`: a ready client (tests pass a LiveSethu on a mock transport); else one for the mode."""
    if inner is None:
        if settings.sethu_mode == "mock":
            inner = avita_mock(clock)
        else:
            inner = LiveSethu(settings.sethu_base_url, settings.sethu_api_key)
    return LoggedSethu(inner, settings.db_path)
