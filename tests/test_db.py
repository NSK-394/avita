from app.db import init_db, ping


def test_init_db_creates_file_and_is_idempotent(tmp_path):
    path = tmp_path / "avita.db"
    init_db(path)
    init_db(path)
    assert path.exists()
    assert ping(path) is True


def test_ping_is_false_for_unusable_path(tmp_path):
    assert ping(tmp_path) is False  # a directory is not a database


def test_ping_does_not_create_a_missing_db(tmp_path):
    path = tmp_path / "missing.db"
    assert ping(path) is False
    assert not path.exists()
