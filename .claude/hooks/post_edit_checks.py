#!/usr/bin/env python3
"""PostToolUse (Write|Edit|MultiEdit): secrets scan on the edited file + run tests.

Exit 2 sends stderr back to Claude so failures get fixed immediately.
Tests run only after code edits, only if tests exist: pytest (Python) and/or
`npm test` (if package.json defines a real test script).
"""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

CODE_EXT = {".py", ".js", ".ts", ".mjs", ".cjs", ".json", ".yaml", ".yml", ".toml", ".env", ".sh"}
SECRET_RES = {
    "private key": re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----"),
    "AWS access key": re.compile(r"AKIA[0-9A-Z]{16}"),
    "GitHub token": re.compile(r"gh[pousr]_[A-Za-z0-9]{36,}"),
    "Slack token": re.compile(r"xox[abprs]-[A-Za-z0-9-]{10,}"),
    "JWT": re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}"),
    "Bearer token": re.compile(r"Bearer\s+[A-Za-z0-9\-._~+/]{20,}=*"),
    "Sethu API key": re.compile(r"sk_sethu_[A-Za-z0-9_-]{20,}"),
    "Sethu session token": re.compile(r"ss_sethu_[A-Za-z0-9_-]{20,}"),
    "hardcoded secret": re.compile(
        r"(?i)(api[_-]?key|auth[_-]?token|secret|password|passwd|setu[_-]?token)\s*[:=]\s*['\"][^'\"\s]{12,}['\"]"
    ),
}
TAIL = 40


def scan_secrets(path: Path) -> list[str]:
    if path.name in {".env.example", "post_edit_checks.py"} or not path.is_file():
        return []
    try:
        text = path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return []
    hits = []
    for n, line in enumerate(text.splitlines(), 1):
        if "secret-ok" in line.lower():
            continue
        for label, rx in SECRET_RES.items():
            if rx.search(line):
                hits.append(f"  {path.name}:{n}: possible {label}")
    if path.name == ".env":
        root = Path(os.environ.get("CLAUDE_PROJECT_DIR", "."))
        gi = root / ".gitignore"
        if not gi.exists() or ".env" not in gi.read_text(encoding="utf-8", errors="ignore"):
            hits.append("  .env exists but is not in .gitignore")
    return hits


def run(cmd: list[str], cwd: Path) -> tuple[int, str]:
    try:
        p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=100)
        return p.returncode, (p.stdout + p.stderr)
    except subprocess.TimeoutExpired:
        return 1, f"{' '.join(cmd)} timed out after 100s"
    except FileNotFoundError as e:
        return 1, str(e)


def project_python(root: Path) -> str:
    """Prefer the project's .venv so tests see its dependencies, not the system Python's."""
    for rel in (".venv/Scripts/python.exe", ".venv/bin/python"):
        candidate = root / rel
        if candidate.exists():
            return str(candidate)
    return sys.executable


def run_tests(root: Path) -> list[str]:
    out = []
    has_py_tests = any(root.glob("tests/**/test_*.py")) or any(root.glob("tests/**/*_test.py"))
    if has_py_tests:
        code, log = run([project_python(root), "-m", "pytest", "-q", "-x", "--no-header", "-p", "no:cacheprovider"], root)
        if "No module named pytest" in log:
            out.append("pytest not installed: run `pip install pytest`")
        elif code not in (0, 5):  # 5 = no tests collected
            out.append("pytest FAILED:\n" + "\n".join(log.strip().splitlines()[-TAIL:]))
    pkg = root / "package.json"
    if pkg.exists() and shutil.which("npm"):
        try:
            script = json.loads(pkg.read_text(encoding="utf-8")).get("scripts", {}).get("test", "")
        except (json.JSONDecodeError, OSError):
            script = ""
        if script and "no test specified" not in script:
            code, log = run(["npm", "test", "--silent"], root)
            if code != 0:
                out.append("npm test FAILED:\n" + "\n".join(log.strip().splitlines()[-TAIL:]))
    return out


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0
    fp = (data.get("tool_input") or {}).get("file_path") or ""
    if not fp:
        return 0
    path = Path(fp)
    root = Path(os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or ".")

    problems = []
    secrets = scan_secrets(path)
    if secrets:
        problems.append("SECRETS SCAN:\n" + "\n".join(secrets) + "\n  Move secrets to .env (gitignored). Mark false positives with 'secret-ok'.")
    if path.suffix.lower() in CODE_EXT:
        problems += run_tests(root)

    if problems:
        print("\n\n".join(problems), file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
