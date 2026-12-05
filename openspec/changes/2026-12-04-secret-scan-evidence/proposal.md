# Proposal: secret scan and evidence safety

## Why

The current secret gate matches a runtime assignment of a login response token in `scripts/yang-frontend-io-smoke.sh`. That creates a false positive. The same smoke script also writes full login responses to JSONL, so a real session token can enter an evidence file. These are separate, concrete security problems in the course acceptance path.

## What

- Distinguish runtime variable assignment from literal credentials without suppressing detection of hard-coded secrets.
- Prevent login tokens, Authorization headers, passwords, and sensitive payloads from entering new smoke evidence or terminal output.
- Add positive and negative scanner regressions and verify scanner execution errors fail the gate.
- Record the scope of any redaction of existing evidence without changing its test conclusions.

## Out of scope

- Rotating credentials or rewriting Git history; the project submitter must handle any confirmed exposure.
- Changing teaching business behavior or removing the smoke test from the scanner.
- Replacing the existing security gate or changing unrelated modules.
