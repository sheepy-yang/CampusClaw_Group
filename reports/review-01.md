# Review 01 — secret and evidence handling

- Date: 2026-12-04. Harness: AI code review plus `scripts/check-secrets.sh`, its six-case regression script, and evidence-redaction tests.
- Object and criterion: OpenSpec `2026-12-04-secret-scan-evidence`; detect literal secrets without false positives, fail closed on scanner errors, and never record or print recoverable login credentials.
- Finding: the scanner misclassified a runtime token assignment and a Markdown anchor; historical frontend I/O evidence held recoverable session tokens; a summary test could regenerate them. Later review also found `deploy.sh smoke` printed the login response.
- Code: `scripts/check-secrets.sh`, `scripts/yang_frontend_io_smoke.py`, `api/internal/teaching/frontend_io_summary_test.go`, `deploy.sh`, `Makefile`.
- Repair: narrow scanner matching, recursive evidence sanitization and historical redaction, safe regeneration, and discard the smoke login response body. No detection paths were excluded.
- Tests: six scanner cases and two redaction tests passed; `make check-security` exited 0; actual `make smoke` exited 0 without token output. The initial scanner regression failed before the fix; the initial `make smoke` on Windows failed before script execution and was corrected.
- Replay: `bash scripts/test-check-secrets.sh`, `python scripts/test_evidence_redaction.py`, `make check-security`, `make smoke`.
- Remaining risk: a future new evidence writer needs its own sanitization review; non-author human review is still pending. Detailed evidence: `reports/automated/secret-scan-baseline-2026-12-04.md`.
