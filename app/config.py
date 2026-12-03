"""App settings from environment variables, with .env as a fallback.

The Sethu API key is held here and nowhere else in config: it is excluded from
repr/str, and error messages never include any value read from the environment.
"""
from __future__ import annotations

import os
from collections.abc import Mapping
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import dotenv_values

MODES = ("mock", "live")
DEFAULT_BASE_URL = "https://api.13-126-76-180.sslip.io"
DEFAULT_DB_PATH = "avita.db"


class ConfigError(ValueError):
    """Bad configuration. Messages never include secret values."""


@dataclass(frozen=True)
class Settings:
    sethu_mode: str
    sethu_base_url: str
    db_path: str
    sethu_api_key: str = field(default="", repr=False)


def load_settings(
    environ: Mapping[str, str] | None = None,
    env_file: str | os.PathLike[str] | None = ".env",
) -> Settings:
    """Build Settings. Process env (or `environ`) wins over values in `env_file`."""
    values: dict[str, str] = {}
    if env_file is not None and Path(env_file).is_file():
        values.update({k: v for k, v in dotenv_values(env_file).items() if v is not None})
    env = os.environ if environ is None else environ
    values.update({k: v for k, v in env.items() if v.strip()})  # an empty var must not mask .env

    mode = values.get("SETHU_MODE", "").strip().lower() or "mock"
    if mode not in MODES:
        raise ConfigError("SETHU_MODE must be 'mock' or 'live'")

    base_url = (values.get("SETHU_BASE_URL", "").strip() or DEFAULT_BASE_URL).rstrip("/")
    api_key = values.get("SETHU_API_KEY", "").strip()
    if mode == "live":
        if not api_key:
            raise ConfigError("SETHU_MODE=live needs SETHU_API_KEY set in .env")
        if not base_url.lower().startswith("https://"):
            raise ConfigError("SETHU_MODE=live needs an https:// SETHU_BASE_URL so the key never travels in clear text")

    return Settings(
        sethu_mode=mode,
        sethu_base_url=base_url,
        db_path=values.get("AVITA_DB_PATH", "").strip() or DEFAULT_DB_PATH,
        sethu_api_key=api_key,
    )
