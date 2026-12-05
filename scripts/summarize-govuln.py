#!/usr/bin/env python3
"""Summarize govulncheck JSON stream without including source or secrets."""

import argparse
import collections
import json
from pathlib import Path


def messages(path):
    raw = Path(path).read_text(encoding="utf-8-sig").lstrip()
    decoder = json.JSONDecoder()
    while raw:
        value, end = decoder.raw_decode(raw)
        yield value
        raw = raw[end:].lstrip()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("json_path")
    args = parser.parse_args()
    data = list(messages(args.json_path))
    config = next(item["config"] for item in data if "config" in item)
    osv = {item["osv"]["id"]: item["osv"] for item in data if "osv" in item}
    findings = [item["finding"] for item in data if "finding" in item]
    findings.sort(key=lambda item: (item["trace"][0].get("module", ""), item["osv"],
                                    bool(item["trace"][0].get("package"))))
    counts = collections.Counter("imported package" if item["trace"][0].get("package")
                                 else "required module" for item in findings)
    called = sum(any(frame.get("function") for frame in item["trace"]) for item in findings)
    print("# API govulncheck finding inventory")
    print()
    print(f"- Scanner: {config['scanner_name']} {config['scanner_version']}, source mode, "
          f"Go {config['go_version']}, database updated {config['db_last_modified']}.")
    print(f"- Findings: {len(findings)}; called-symbol paths: {called}; "
          f"imported-package only: {counts['imported package']}; "
          f"required-module only: {counts['required module']}.")
    if findings:
        print("- Severity: the Go vulnerability database entries in this scan do not supply a severity score. "
              "Rows show `unknown` until a cited authoritative advisory supplies one.")
    else:
        print("- Severity: no findings to classify in this scan.")
    print()
    print("| Module | Found | Finding | Fixed | Depth | Severity |")
    print("|---|---|---|---|---|---|")
    for finding in findings:
        first = finding["trace"][0]
        detail = osv.get(finding["osv"], {})
        aliases = ", ".join(detail.get("aliases", []))
        id_label = f"[{finding['osv']}](https://pkg.go.dev/vuln/{finding['osv']})"
        if aliases:
            id_label += f" ({aliases})"
        depth = "imported package" if first.get("package") else "required module"
        print(f"| `{first.get('module')}` | `{first.get('version')}` | {id_label} | "
              f"`{finding.get('fixed_version', 'unknown')}` | {depth} | unknown |")


if __name__ == "__main__":
    main()
