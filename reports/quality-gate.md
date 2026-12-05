# Local quality gate record — 2026-12-04
> **Final 2026-12-05 update:** The real-model teacher delivery limitation recorded below was resolved and durable persistence verified. See [final targeted recheck](automated/final-recheck-2026-12-05.md). Earlier failures remain historical evidence.

| Gate | Actual exit and result | Evidence |
|---|---|---|
| `make verify` after `.env` initialization repair | 0, PASS | `reports/automated/env-initialization-2026-12-04.md` |
| Final `make check` with all nineteen OpenSpec change IDs, Go formatting, environment regression and coverage floors | 0, PASS | [Final recheck](automated/final-recheck-2026-12-05.md) |
| Final `make check-security` | 0, PASS after temporary proxy retry; API/MCP zero vulnerability findings at any depth, npm audit zero, secret scan pass | [Final dependency scan](automated/dependency-risk-final-2026-12-05.md) |
| `make check-db` on isolated MySQL test databases | 0, PASS: persistence, rollback and schema/query checks | `reports/automated/database-check-2026-12-04.md` |
| Targeted Redis recovery/persistence tests on isolated Redis logical DB 15 | 0, PASS: four named tests | This record |
| `make up`, `make smoke`, `make load-smoke` with repaired real `.env` | 0 each, PASS; performance gates met | `reports/verification.md`, `reports/bench.md` |
| Real-model `make e2e` before bounded retry | 1, FAIL: 4/5, intermittent `MODEL_OUTPUT_INVALID` on student review path | `reports/review-05.md` |
| Real-model `make e2e` after bounded retry and API rebuild | 0, PASS: 5/5 | `reports/review-05.md` |
| `E2E_BASE_URL=http://127.0.0.1:18188 make e2e` against independent offline stack | 0, PASS: 5/5 | `reports/automated/content-live-2026-12-04.md` |
| 30-second k6 core reads and search after Qdrant fix | 0, PASS: 760 requests, zero failures, p95 930.94 ms, 24.71 requests/s | `reports/automated/k6-search-repair-2026-12-04.md` |
| Remote GitHub Actions, branch protection, PR review | NOT RUN / not inspected by Agent under the human Git/GitHub rule | Requires project submitter |

The first `make check-security` attempt after later edits failed at a Go module metadata network timeout. A second full run with a process-local proxy exited 0; neither audit nor integrity checks were disabled. An earlier E2E run had a real `MODEL_OUTPUT_INVALID` failure and was repaired with a failing regression before the final 5/5 run. These failed runs remain documented in `reports/automated/acceptance-run-2026-12-04.md` and `reports/automated/review-path-e2e-2026-12-04.md`.

After the independent tests, the `campusclaw_acceptance` containers were stopped with `docker compose down` **without `-v`**; their volumes were retained. The ignored `.env.acceptance` file remains local and must not be committed. The real `.env` deployment remains running; ignored `.env.backup-2026-12-04` and `.env.backup-2026-12-05` backups remain local.

## CI wiring checked locally

`.github/workflows/quality.yml` triggers on pull requests and main pushes. Its quality job invokes `make check`, which now includes OpenSpec, OpenAPI, Go tests/vet, frontend build/audit, Compose validation, formatting and coverage. Separate steps run race detection, Redis recovery and isolated MySQL checks. The security job invokes `make check-security`. Container and E2E jobs build the stack, run browser workflows, the bounded performance gate and k6. No `continue-on-error` was introduced. The actual remote CI status remains **NOT RUN**.
