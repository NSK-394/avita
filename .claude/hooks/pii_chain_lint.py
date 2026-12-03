#!/usr/bin/env python3
"""PreToolUse (Write|Edit|MultiEdit): block personal data in chain-bound code/payloads.

Chain-bound = path under a chain/ setu/ anchors/ dir, filename containing
chain|anchor|setu_payload, OR file text mentioning setu_client / SETU_BASE_URL.
Blocks (exit 2) if such text contains PII field names used as keys/args, or raw
Aadhaar / Indian mobile / email values. Override one line with: pii-ok: <reason>
"""
import json
import re
import sys
from pathlib import Path

CODE_EXT = {".py", ".js", ".ts", ".mjs", ".cjs", ".json", ".yaml", ".yml", ".sh", ".http", ".toml", ""}
CHAIN_DIRS = {"chain", "onchain", "setu", "anchors", "setu_payloads"}
CHAIN_NAME = re.compile(r"(chain|anchor|setu_payload)", re.I)
SETU_MARKER = re.compile(r"setu_client|SETU_BASE_URL|SetuClient|sethu_client|SETHU_BASE_URL|SethuClient", re.I)

PII_KEYS = (
    "name|full_name|first_name|last_name|holder_name|student_name|patient_name|farmer_name|"
    "dob|date_of_birth|birth_date|aadhaar|aadhar|aadhaar_number|uid_number|"
    "phone|mobile|phone_number|mobile_number|email|email_id|address|home_address|"
    "roll_number|roll_no|pan|pan_number"
)
# key used as dict key / JSON key / kwarg / YAML key, not part of a longer identifier
KEY_RE = re.compile(rf'(?<![\w.])["\']?({PII_KEYS})["\']?\s*[:=](?!=)', re.I)
VALUE_RES = {
    "aadhaar-like number": re.compile(r"(?<!\d)[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?!\d)"),
    "indian mobile number": re.compile(r"(?<![\d\w])(?:\+91[ -]?)?[6-9]\d{9}(?!\d)"),
    "email address": re.compile(r"[\w.+-]+@[\w-]+\.[\w.]{2,}"),
}


def chain_bound(path: Path, text: str) -> bool:
    parts = {p.lower() for p in path.parts}
    if parts & CHAIN_DIRS or CHAIN_NAME.search(path.name):
        return True
    if SETU_MARKER.search(text):
        return True
    try:
        if path.exists() and SETU_MARKER.search(path.read_text(encoding="utf-8", errors="ignore")):
            return True
    except OSError:
        pass
    return False


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0
    ti = data.get("tool_input", {}) or {}
    fp = ti.get("file_path") or ""
    if not fp:
        return 0
    path = Path(fp)
    if path.suffix.lower() not in CODE_EXT or path.name.lower().endswith((".md", ".txt")):
        return 0
    if "tests" in {p.lower() for p in path.parts}:
        return 0  # attack tests deliberately contain PII-shaped fixtures

    chunks = [ti.get("content") or "", ti.get("new_string") or ""]
    chunks += [e.get("new_string", "") for e in ti.get("edits", []) or []]
    text = "\n".join(c for c in chunks if c)
    if not text or not chain_bound(path, text):
        return 0

    findings = []
    for n, line in enumerate(text.splitlines(), 1):
        if "pii-ok" in line.lower():
            continue
        for m in KEY_RE.finditer(line):
            findings.append(f"  line {n}: PII field '{m.group(1)}' -> {line.strip()[:90]}")
        for label, rx in VALUE_RES.items():
            if rx.search(line):
                findings.append(f"  line {n}: {label} -> {line.strip()[:90]}")

    if findings:
        print(
            f"BLOCKED by no-PII-on-chain lint: {fp} is chain-bound and contains personal data.\n"
            + "\n".join(findings[:15])
            + "\nFix: send only DIDs, schema IDs, salted digests, status, or derived booleans to SETU. "
            "Keep PII in the app DB. If a hit is a false positive, add 'pii-ok: <reason>' on that line.",
            file=sys.stderr,
        )
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
