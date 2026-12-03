#!/usr/bin/env python3
"""Stop hook: copy every 'DECISION: ...' line Claude wrote in this session into DECISIONS.md.

Deterministic (no LLM): Claude marks decisions with a line starting 'DECISION:'
(convention in CLAUDE.md). New ones are appended under a timestamp; duplicates skipped.
Never blocks stopping.
"""
import json
import os
import re
import sys
from datetime import datetime
from pathlib import Path

DEC_RE = re.compile(r"^\s*(?:[-*>]\s*)?\**DECISION:?\**:?\s*(.+)$", re.I | re.M)


def texts(entry: dict):
    msg = entry.get("message") or {}
    content = msg.get("content")
    if isinstance(content, str):
        yield content
    elif isinstance(content, list):
        for block in content:
            if isinstance(block, dict) and block.get("type") == "text":
                yield block.get("text", "")


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except json.JSONDecodeError:
        return 0
    tp = data.get("transcript_path")
    if not tp or not Path(tp).exists():
        return 0
    root = Path(os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or ".")
    log = root / "DECISIONS.md"

    found = []
    with open(tp, encoding="utf-8", errors="ignore") as f:
        for raw in f:
            try:
                entry = json.loads(raw)
            except json.JSONDecodeError:
                continue
            if entry.get("type") != "assistant":
                continue
            for t in texts(entry):
                found += [m.strip().rstrip("*").strip() for m in DEC_RE.findall(t)]

    existing = log.read_text(encoding="utf-8") if log.exists() else "# DECISIONS\n\n"
    new = [d for d in dict.fromkeys(found) if d and d not in existing]
    if new:
        stamp = datetime.now().strftime("%Y-%m-%d %H:%M")
        block = f"\n## {stamp}\n" + "".join(f"- {d}\n" for d in new)
        log.write_text(existing.rstrip("\n") + "\n" + block, encoding="utf-8")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception:  # never block Stop
        sys.exit(0)
