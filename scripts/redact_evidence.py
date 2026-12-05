#!/usr/bin/env python3
"""Redact known credential fields in the existing frontend I/O evidence."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
JSONL = ROOT / "docs/yang-evaluation/frontend-io-results.jsonl"
MARKDOWN = JSONL.with_suffix(".md")
SENSITIVE = {"token", "password", "authorization", "cookie", "api_key", "secret"}


def redact(value, values):
    if isinstance(value, dict):
        result = {}
        for key, item in value.items():
            if key.lower() in SENSITIVE:
                if isinstance(item, str) and item and item != "[REDACTED]":
                    values.add(item)
                result[key] = "[REDACTED]"
            else:
                result[key] = redact(item, values)
        return result
    if isinstance(value, list):
        return [redact(item, values) for item in value]
    return value


def main():
    values = set()
    rows = [json.loads(line) for line in JSONL.read_text(encoding="utf-8").splitlines() if line.strip()]
    safe_rows = [redact(row, values) for row in rows]
    JSONL.write_text("".join(json.dumps(row, ensure_ascii=False) + "\n" for row in safe_rows), encoding="utf-8")
    if MARKDOWN.exists():
        content = MARKDOWN.read_text(encoding="utf-8")
        for value in sorted(values, key=len, reverse=True):
            content = content.replace(value, "[REDACTED]")
            if len(value) >= 12:
                content = content.replace(value[:12] + "…", "[REDACTED]")
        MARKDOWN.write_text(content, encoding="utf-8")
    print(f"redacted {len(values)} distinct sensitive field values across {len(rows)} evidence records")


if __name__ == "__main__":
    main()
