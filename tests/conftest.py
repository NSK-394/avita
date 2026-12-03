"""Shared test setup.

Network guard: tests may only open loopback connections. Anything else (Sethu
included) raises before a packet leaves the machine, so the automatic pytest
run after every edit can never reach Sethu. Live probes live in
tests/sethu_probe.py, which pytest does not collect, and are run by P1 only.
"""
import asyncio.proactor_events
import asyncio.selector_events
import socket

import pytest
from fastapi.testclient import TestClient

from app.config import load_settings
from app.main import create_app

_LOOPBACK = {"127.0.0.1", "::1", "localhost"}


def _refuse_unless_loopback(host) -> None:
    if isinstance(host, bytes):
        host = host.decode()
    if host is not None and host not in _LOOPBACK:
        raise RuntimeError(f"network blocked in tests (tried {host!r}). Use the mock Sethu client.")


def _guard_connect(real_connect):
    def connect(sock, address):
        if sock.family in (socket.AF_INET, socket.AF_INET6):
            _refuse_unless_loopback(address[0])
        return real_connect(sock, address)

    return connect


def _guard_getaddrinfo(real_getaddrinfo):
    def getaddrinfo(host, *args, **kwargs):
        _refuse_unless_loopback(host)  # stops DNS lookups of outside hosts, Sethu's included
        return real_getaddrinfo(host, *args, **kwargs)

    return getaddrinfo


def _guard_sock_connect(real_sock_connect):
    async def sock_connect(loop, sock, address):
        if sock.family in (socket.AF_INET, socket.AF_INET6):
            _refuse_unless_loopback(address[0])
        return await real_sock_connect(loop, sock, address)

    return sock_connect


def pytest_configure(config):
    socket.socket.connect = _guard_connect(socket.socket.connect)
    socket.socket.connect_ex = _guard_connect(socket.socket.connect_ex)
    socket.getaddrinfo = _guard_getaddrinfo(socket.getaddrinfo)
    # Async clients connect through the event loop (ConnectEx on Windows), not socket.connect.
    for loop_cls in (asyncio.selector_events.BaseSelectorEventLoop, asyncio.proactor_events.BaseProactorEventLoop):
        loop_cls.sock_connect = _guard_sock_connect(loop_cls.sock_connect)


@pytest.fixture
def settings(tmp_path):
    # env_file=None: tests never read the developer's real .env (which may hold a live key).
    return load_settings(environ={"AVITA_DB_PATH": str(tmp_path / "test.db")}, env_file=None)


@pytest.fixture
def client(settings):
    with TestClient(create_app(settings)) as c:
        yield c
