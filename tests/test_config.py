import pytest

from app.config import ConfigError, load_settings

FAKE_KEY = "fake-key-for-tests-only-0000"  # secret-ok: not a real key


def test_defaults_to_mock_mode_with_no_key():
    s = load_settings(environ={}, env_file=None)
    assert s.sethu_mode == "mock"
    assert s.sethu_api_key == ""


def test_mode_is_case_and_space_insensitive():
    assert load_settings(environ={"SETHU_MODE": " Mock "}, env_file=None).sethu_mode == "mock"


def test_rejects_unknown_mode():
    with pytest.raises(ConfigError, match="SETHU_MODE"):
        load_settings(environ={"SETHU_MODE": "prod"}, env_file=None)


def test_live_mode_requires_api_key():
    with pytest.raises(ConfigError, match="SETHU_API_KEY"):
        load_settings(environ={"SETHU_MODE": "live"}, env_file=None)


def test_live_mode_requires_https_base_url():
    env = {"SETHU_MODE": "live", "SETHU_API_KEY": FAKE_KEY, "SETHU_BASE_URL": "http://example.test"}
    with pytest.raises(ConfigError, match="https"):
        load_settings(environ=env, env_file=None)


def test_https_scheme_check_is_case_insensitive():
    env = {"SETHU_MODE": "live", "SETHU_API_KEY": FAKE_KEY, "SETHU_BASE_URL": "HTTPS://example.test"}
    assert load_settings(environ=env, env_file=None).sethu_mode == "live"


def test_empty_env_value_does_not_mask_dotenv(tmp_path):
    env_file = tmp_path / ".env"
    env_file.write_text("AVITA_DB_PATH=from-file.db\n")
    assert load_settings(environ={"AVITA_DB_PATH": ""}, env_file=env_file).db_path == "from-file.db"


def test_live_mode_with_key_loads():
    s = load_settings(environ={"SETHU_MODE": "live", "SETHU_API_KEY": FAKE_KEY}, env_file=None)
    assert s.sethu_mode == "live"
    assert s.sethu_base_url.startswith("https://")


def test_base_url_trailing_slash_is_stripped():
    s = load_settings(environ={"SETHU_BASE_URL": "https://example.test/"}, env_file=None)
    assert s.sethu_base_url == "https://example.test"


def test_repr_and_str_never_show_api_key():
    s = load_settings(environ={"SETHU_MODE": "live", "SETHU_API_KEY": FAKE_KEY}, env_file=None)
    assert FAKE_KEY not in repr(s)
    assert FAKE_KEY not in str(s)


def test_config_errors_never_show_api_key():
    with pytest.raises(ConfigError) as exc:
        load_settings(environ={"SETHU_MODE": "bogus", "SETHU_API_KEY": FAKE_KEY}, env_file=None)
    assert FAKE_KEY not in str(exc.value)


def test_process_env_wins_over_dotenv_file(tmp_path):
    env_file = tmp_path / ".env"
    env_file.write_text("SETHU_MODE=live\nAVITA_DB_PATH=from-file.db\n")
    s = load_settings(environ={"SETHU_MODE": "mock", "AVITA_DB_PATH": "from-env.db"}, env_file=env_file)
    assert s.sethu_mode == "mock"
    assert s.db_path == "from-env.db"


def test_reads_dotenv_file_when_env_unset(tmp_path):
    env_file = tmp_path / ".env"
    env_file.write_text("AVITA_DB_PATH=custom.db\n")
    assert load_settings(environ={}, env_file=env_file).db_path == "custom.db"


def test_missing_dotenv_file_is_fine(tmp_path):
    assert load_settings(environ={}, env_file=tmp_path / "missing.env").sethu_mode == "mock"


def test_cors_origins_default_to_local_dev_servers():
    assert "http://localhost:5173" in load_settings(environ={}, env_file=None).cors_origins


def test_cors_origins_are_comma_separated_and_trimmed():
    s = load_settings(environ={"AVITA_CORS_ORIGINS": " https://a.example/ , http://b.example:8080 "}, env_file=None)
    assert s.cors_origins == ("https://a.example", "http://b.example:8080")


def test_v1_cutoff_is_optional_and_needs_a_timezone():
    assert load_settings(environ={}, env_file=None).v1_cutoff is None
    s = load_settings(environ={"AVITA_V1_CUTOFF": "2026-12-05T10:00:00+05:30"}, env_file=None)
    assert s.v1_cutoff.utcoffset().total_seconds() == 19800
    with pytest.raises(ConfigError, match="timezone"):
        load_settings(environ={"AVITA_V1_CUTOFF": "2026-12-05T10:00:00"}, env_file=None)
    with pytest.raises(ConfigError, match="ISO 8601"):
        load_settings(environ={"AVITA_V1_CUTOFF": "saturday"}, env_file=None)


def test_default_db_file_depends_on_the_mode():
    assert load_settings(environ={}, env_file=None).db_path == "avita-mock.db"
    live = load_settings(environ={"SETHU_MODE": "live", "SETHU_API_KEY": FAKE_KEY}, env_file=None)
    assert live.db_path == "avita-live.db"
