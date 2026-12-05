#!/usr/bin/env python3
"""Measure and enforce Go statement coverage for both modules."""

from __future__ import annotations

import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FLOORS = {
    "api": {
        "total": 50.0,
        "internal/content": 60.0,
        "internal/tutoring": 65.0,
        "internal/teaching/modules/evaluation": 70.0,
    },
    "mcp-teaching-tools": {"total": 70.0, "internal/mcp": 75.0},
}


def missed_floors(measured: dict[str, float], floors: dict[str, float]) -> list[str]:
    return [f"{name}: {measured.get(name, -1):.1f}% < {floor:.1f}%"
            for name, floor in floors.items() if measured.get(name, -1) < floor]


def measure(module: str, profile: Path) -> dict[str, float]:
    cwd = ROOT / module
    result = subprocess.run(
        ["go", "test", f"-coverprofile={profile}", "./..."],
        cwd=cwd, text=True, capture_output=True, check=False,
    )
    if result.returncode:
        print(result.stdout)
        print(result.stderr)
        raise RuntimeError(f"{module} coverage test failed with exit {result.returncode}")
    measured: dict[str, float] = {}
    for line in result.stdout.splitlines():
        match = re.search(r"^ok\s+(\S+)\s+.*coverage: ([\d.]+)%", line)
        if match and f"/{module}/" in match.group(1):
            name = match.group(1).split(f"/{module}/", 1)[1]
            measured[name] = float(match.group(2))
    total = subprocess.run(
        ["go", "tool", "cover", f"-func={profile}"],
        cwd=cwd, text=True, capture_output=True, check=False,
    )
    if total.returncode:
        raise RuntimeError(f"{module} cover profile could not be read: {total.stderr.strip()}")
    match = re.search(r"^total:.*?([\d.]+)%\s*$", total.stdout, re.MULTILINE)
    if not match:
        raise RuntimeError(f"{module} total coverage missing")
    measured["total"] = float(match.group(1))
    return measured


def main() -> int:
    failed = False
    for module, floors in FLOORS.items():
        output = ROOT / module / "coverage"
        output.mkdir(exist_ok=True)
        measured = measure(module, output / "coverage.out")
        for name, floor in floors.items():
            print(f"{module} {name}: {measured.get(name, -1):.1f}% (floor {floor:.1f}%)")
        for message in missed_floors(measured, floors):
            print(f"FAIL {module} {message}")
            failed = True
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
