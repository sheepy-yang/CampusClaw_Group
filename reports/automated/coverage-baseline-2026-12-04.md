# Go coverage baseline and gate — 2026-12-04

- Initial `go test -cover ./...` passed for API and MCP. `go test -coverprofile=... ./...` plus `go tool cover -func=...` measured API overall 54.1% and MCP overall 73.7%.
- Focused package baselines: API content 65.7%, tutoring 68.0%, evaluation 72.6%; MCP core 78.7%. Infrastructure packages `store` 14.5% and `queue` 15.9% need deeper integration coverage and are not represented as adequately covered by this gate.
- Floors: API overall 50%, content 60%, tutoring 65%, evaluation 70%; MCP overall 70%, MCP core 75%. These are roughly 3–5 percentage points below the measured baseline to allow stable instrumentation changes while failing material regressions. The module totals include all packages, including command and infrastructure packages with zero coverage.
- `python scripts/test_check_coverage.py` passed two tests for exact-floor acceptance and below-floor/missing-metric rejection. `make check-coverage` exited 0 and printed every measurement and floor. `make check` now depends on the coverage target, so the existing CI `make check` step includes it; remote CI is **NOT RUN**.
- Status: **PASS** for the configured gate; remaining risk is low `store` and `queue` statement coverage, addressed separately through real MySQL and Redis integration tests.
