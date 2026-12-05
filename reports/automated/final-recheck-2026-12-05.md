# Final targeted recheck — 2026-12-05

This addendum supersedes the older `needs_revision` delivery-limit statements in the 2026-12-04 snapshots. The older failure evidence is intentionally retained. All commands below were run locally; remote CI and human pedagogical approval remain NOT RUN.

## Durable real-model teacher workflow

- Initial failure: the first three gateway candidates remained `needs_revision` with citation-content mismatch and unsupported content. The immutable `mat-1` seed chunks were complete. The prompt had supplied source text but no exact copyable citation object. A focused prompt regression failed before adding seven-field `allowedCitations`, including `snippet`. The independent review rules were unchanged.
- A later exercise still failed `ANSWER_NOT_GROUNDED` for one choice. Demo teacher correction through `python scripts/verify-teacher-revision.py --content-id content-162305-19` used the existing immutable snippet, then normal confirm/publish endpoints. Exit 0, reviewer passed, student read showed no answer or explanation. This was a test identity action, not human semantic approval.
- `python -u scripts/verify-teacher-live.py` generated lesson `content-162242-8` and preview `content-162252-13` with `course-chat`; both independent reviews passed with no issue codes. The test teacher confirmed the lesson and confirmed/published the preview; a student could read the published preview. The script then generated exercise `content-162305-19`, correctly stopped with `ANSWER_NOT_GROUNDED` (exit 1); the separate normal revision command above completed it.
- `python -u scripts/verify-teacher-live.py --existing-lesson content-162242-8 --existing-preview content-162252-13 --existing-proposition content-162305-19` exited 0. Virtual task `task-162340-29` reached `pending_confirmation`; simulation `simulation-162340-30` was confirmed through the normal content endpoint. Its persisted `payload.drillReport.model` is `course-chat`, with three dialogue turns, three risks and three suggestions. The first script version looked at top-level `usage.model` and printed null; a read-only follow-up located and asserted the actual report field.
- After `docker compose restart api worker nginx`, read-only `python scripts/verify-teacher-live.py --verify-only --existing-lesson content-162242-8 --existing-preview content-162252-13 --existing-proposition content-162305-19 --existing-simulation simulation-162340-30` exited 0. All four IDs retained confirmed/published state; published exercise and preview were student-readable. These records are durable MySQL evidence.
- Earlier 2026-12-04 confirmed/published model results were **not durable**: the then-active `MYSQL_DSN` had a concatenated query parameter and the API had silently selected memory persistence. Those results remain useful for prompt diagnosis only and are not counted as final persistence acceptance.

## Environment and database defect

- A regression in `scripts/test-fill-env-defaults.sh` first failed on the exact DSN query. `scripts/fill-env-defaults.sh` had failed to escape `&` in a sed replacement. The real `.env` was backed up to ignored `.env.backup-2026-12-05` before repairing only the known malformed demo DSN; existing model key and other nonempty values were preserved.
- `api/internal/config/config_test.go` first failed because malformed DSN startup was accepted. `config.go` now calls the MySQL driver's DSN parser during API and Worker config load and reports only `MYSQL_DSN is invalid`, without exposing credentials. The focused regression exited 0 after the fix.
- Final isolated `make check-db` in Go 1.27.3 Alpine on `campusclaw-group_default`: exit 0, three real MySQL tests passed. `EXPLAIN`: document `ref`/PRIMARY, index `eq_ref`/PRIMARY; 500-row indexed query 4.605688 ms. The first rerun with `sh -lc` failed because Alpine login shell removed Go from PATH; retry with `sh -c` passed. Both DSNs addressed only `campusclaw_test` and `campusclaw_schema_test`; no demonstration data or volume was deleted.

## Final gates

| Command | Exit | Result |
|---|---:|---|
| `make check` (includes `make verify`) | 0 | 19 OpenSpec strict validations, OpenAPI, API/MCP Go test and vet, frontend build/audit, Compose config, environment regression, format and coverage all PASS. API total 54.4%; MCP total 73.7%. |
| `make check-security` direct first attempt | 1 | Go proxy metadata connection timeout; no security verdict from this attempt. |
| `make check-security` with process-local proxy at port 7897 | 0 | API and MCP `govulncheck`: **No vulnerabilities found**; npm audit 0; secret scan PASS. Proxy variables restored in the execution process. |
| `make check-db` on two isolated test databases | 0 | Persistence, transaction rollback, schema and indexed query PASS. |
| `make smoke` | 0 | Dependency health and teacher login PASS. |
| `E2E_BASE_URL=http://127.0.0.1:18088 make e2e` | 0 | 5/5 Playwright business tests PASS. |
| `make load-smoke` | 0 | 100/100, zero failures, 10 concurrent, 0.111 s, 900.51 requests/s; mean 8.11 ms, p50 6.95 ms, p95 14.71 ms, p99 27.77 ms, max 28.1 ms. All three gates PASS. This is read-path load, not model inference performance. |

`make check-security` and the final Go JSON scan were performed after upgrading the six affected API dependency modules. The baseline 49 findings (including four imported-package findings) and intermediate 45 findings are retained in `dependency-risk-2026-12-04.md` and `dependency-risk-after-2026-12-04.md`. The final source-mode scan found zero findings at any depth in `dependency-risk-final-2026-12-05.md`. The Go database timestamp was 2026-11-24; new future advisories are outside this scan.
