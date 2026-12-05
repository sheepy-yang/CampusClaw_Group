# High-risk check: concurrent publishing

- Date: 2026-12-04. Method: Go race detector, repeated ten times.
- Object: `api/internal/content/service_test.go`, `TestConcurrentPublishIsIdempotent`; concurrent publication, idempotent result, consistent version and frozen digest.
- Criterion: all assertions pass in every run and the race detector reports no data race.
- Command from `api`: `go test -race ./internal/content -run '^TestConcurrentPublishIsIdempotent$' -count=10 -v` (a workspace-local `GOCACHE` was used for the Windows sandbox).
- Actual result: exit 0; ten `PASS` results, no race warning. Status: **PASS**.
- Limit: this verifies the in-process concurrent path; distributed concurrency requires a separate integration check.
