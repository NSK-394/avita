"""Picks the Sethu client for SETHU_MODE. Every client is wrapped in LoggedSethu."""
from __future__ import annotations

from collections.abc import Callable
from datetime import datetime

from app.chain.base import UnavailableSethu
from app.chain.calllog import LoggedSethu
from app.chain.mock import avita_mock, utc_now
from app.config import Settings


def make_sethu(settings: Settings, *, clock: Callable[[], datetime] = utc_now) -> LoggedSethu:
    inner = avita_mock(clock) if settings.sethu_mode == "mock" else UnavailableSethu()
    return LoggedSethu(inner, settings.db_path)
