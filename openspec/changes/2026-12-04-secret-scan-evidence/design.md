# Design: secret scan and evidence safety

## Approach

Keep `make check-security` as the entry point. Reproduce the current finding using file-name-only scanner output, then classify the matched line by inspecting the source and checking whether a literal value can enter the repository. Keep scanning the complete eligible tree. A narrowly scoped scanner rule or source rewrite may distinguish a command substitution from a quoted credential literal. Regression fixtures must be constructed at runtime so that the fixtures themselves do not appear as secrets in source control.

The smoke script must retain tokens only in process memory for authenticated requests. Its recorder must redact sensitive fields recursively before writing JSONL or printing a response. The recorder must not print raw login responses or Authorization values. Existing evidence should be inspected and, where needed, redacted in place while preserving case status and conclusions; the report must state exactly what was removed.

## ADRs

- Preserve the existing ripgrep-based gate and its nonzero exit on findings or execution failure.
- Prefer a narrow match correction over excluding a path or directory.
- Treat all HTTP responses, including login responses, as untrusted and potentially sensitive.

## Failure modes

- A missing or failing `rg` must fail the gate.
- A malformed or unexpected login response must fail the smoke run without logging the raw body.
- A failed HTTP request must retain a useful status and sanitized error summary, without exposing credentials.
- Any unresolved possible credential in historical evidence remains a reported risk until checked and redacted.
