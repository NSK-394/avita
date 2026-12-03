import asyncio
import socket

import pytest

# 203.0.113.0/24 is TEST-NET-3: never routed, and the guard refuses before connecting anyway.
OUTSIDE = ("203.0.113.10", 443)


def test_outbound_connection_is_blocked():
    with pytest.raises(RuntimeError, match="network blocked"):
        socket.create_connection(OUTSIDE, timeout=1)


def test_connect_ex_is_blocked():
    s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        with pytest.raises(RuntimeError, match="network blocked"):
            s.connect_ex(OUTSIDE)
    finally:
        s.close()


def test_dns_lookup_of_outside_host_is_blocked():
    # .invalid is reserved (RFC 2606). The guard must refuse before any DNS query leaves the machine.
    with pytest.raises(RuntimeError, match="network blocked"):
        socket.getaddrinfo("avita-guard-test.invalid", 443)


def test_asyncio_connection_is_blocked():
    # On Windows the Proactor loop connects via ConnectEx, not socket.connect.
    async def attempt():
        await asyncio.wait_for(asyncio.open_connection(*OUTSIDE), timeout=2)

    with pytest.raises(RuntimeError, match="network blocked"):
        asyncio.run(attempt())


def test_loopback_dns_is_allowed():
    assert socket.getaddrinfo("localhost", 80)


def test_loopback_is_allowed():
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.bind(("127.0.0.1", 0))
    server.listen(1)
    try:
        client = socket.create_connection(server.getsockname(), timeout=1)
        client.close()
    finally:
        server.close()
