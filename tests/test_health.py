import os

from fastapi.testclient import TestClient

from app.config import load_settings
from app.main import create_app

FAKE_KEY = "fake-key-for-tests-only-0000"  # secret-ok: not a real key


def test_health_ok_in_mock_mode(client):
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "sethu_mode": "mock", "db": "ok", "version": "0.1.0"}


def test_health_never_shows_api_key(tmp_path):
    env = {"SETHU_MODE": "live", "SETHU_API_KEY": FAKE_KEY, "AVITA_DB_PATH": str(tmp_path / "t.db")}
    with TestClient(create_app(load_settings(environ=env, env_file=None))) as c:
        assert FAKE_KEY not in c.get("/health").text


def test_health_degraded_when_db_unusable(client, settings):
    os.remove(settings.db_path)
    os.mkdir(settings.db_path)  # a directory where the db file was
    body = client.get("/health").json()
    assert body["status"] == "degraded"
    assert body["db"] == "error"
