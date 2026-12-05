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
| PR #1 first GitHub Actions run at `19690f1` | verify PASS; containers PASS; e2e PASS; security FAIL | [Failed security job](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531/job/145642741887?pr=1) |

The first `make check-security` attempt after later edits failed at a Go module metadata network timeout. A second full run with a process-local proxy exited 0; neither audit nor integrity checks were disabled. An earlier E2E run had a real `MODEL_OUTPUT_INVALID` failure and was repaired with a failing regression before the final 5/5 run. These failed runs remain documented in `reports/automated/acceptance-run-2026-12-04.md` and `reports/automated/review-path-e2e-2026-12-04.md`.

After the independent tests, the `campusclaw_acceptance` containers were stopped with `docker compose down` **without `-v`**; their volumes were retained. The ignored `.env.acceptance` file remains local and must not be committed. The real `.env` deployment remains running; ignored `.env.backup-2026-12-04` and `.env.backup-2026-12-05` backups remain local.

## CI wiring checked locally

`.github/workflows/quality.yml` triggers on pull requests and main pushes. Its quality job invokes `make check`, which includes OpenSpec, OpenAPI, Go tests/vet, frontend build/audit, Compose validation, formatting and coverage. Separate steps run race detection, Redis recovery and isolated MySQL checks. The security job invokes `make check-security`. Container and E2E jobs build the stack, run browser workflows, the bounded performance gate and k6. No `continue-on-error` was introduced. The first actual PR run is recorded below.

## PR #1 security gate: first red run and local patch

- PR: https://github.com/sheepy-yang/CampusClaw_Group/pull/1
- Failed CI job: https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531/job/145642741887?pr=1
- Failing commit: `19690f1`; verify **PASS**, containers **PASS**, e2e **PASS**, security **FAIL**.
- Failure: `govulncheck` found **GO-2026-6859**, an HTTP/1 server crash from a `MaxBytesReader` header race in standard-library `net/http@go1.27.3`. Fixed in `net/http@go1.27.4`. `govulncheck` exited 3, `make check-security` failed, and the Actions job exited 2. [Official advisory](https://pkg.go.dev/vuln/GO-2026-6859).
- Cause: local scans ran with Go 1.27.4 while the PR workflow's `verify` and `security` setup-go steps still selected 1.27.3. The API, Worker and MCP Dockerfiles also built with 1.27.3.
- Fix: those two CI setup-go steps and three Dockerfile build stages now select Go 1.27.4. Active version requirements in README, REQUIREMENTS, dependency documentation and OpenSpec config were aligned. Compose has no Go version override. `api/go.mod` (Go 1.26.0) and `mcp-teaching-tools/go.mod` (Go 1.24.2) retain their minimum language versions. No module dependency was upgraded, and govulncheck remains enabled.
- Local verification on 2026-12-05: OpenSpec strict validation of `2026-12-05-go-toolchain-security` exited 0. `go version` returned `go1.27.4 windows/amd64`. API and MCP `go test ./...`, `go vet ./...`, and `govulncheck@v1.9.0 ./...` exited 0; both scans reported `No vulnerabilities found.` `docker compose config --quiet` exited 0. `docker compose build api worker mcp` exited 0 after a temporary local proxy retry and built all three images from `golang:1.27.4-alpine`.
- Local full `make check-security`: **not completed**. The local WSL Bash environment lacked `rg`; `scripts/check-secrets.sh` stopped with ripgrep exit 127 before the other checks. This is an environment limitation, not a green gate result. CI installs ripgrep before running the gate.
- Subsequent human-run full security gate on 2026-12-05: the project member ran `& 'D:\git\Git\bin\bash.exe' -c 'make check-security'` from local PowerShell and reported **PASS**. The secret scan, API security and authorization tests, and MCP unit tests passed; API and MCP govulncheck each reported `No vulnerabilities found`; npm audit reported `found 0 vulnerabilities`. This real Git Bash run resolves the earlier local tooling gap while retaining the failed WSL attempt above as history.
- Remote CI after the patch: **pending verification**. Branch protection interception: **pending verification**. Human review: **pending verification**. No merge result is recorded.
