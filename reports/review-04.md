# Review 04 — fresh vector collection search

- Date: 2026-12-04. Harness: k6 performance gate, AI call-chain review, focused Qdrant regression, rebuilt real Compose API.
- Object and criterion: `2026-12-04-empty-vector-collection-search`; authenticated class-scoped search should work before the first vector upsert, while existing-collection errors remain visible.
- Finding: the first 30-second k6 run failed all 217 search checks. The endpoint returned 503 `RETRIEVAL_UNAVAILABLE`. Qdrant was healthy but its collection was absent (`GET /collections/campusclaw` returned 404). A one-call embedding probe succeeded with dimension 2048. `Qdrant.Search` treated the absent collection as an operational failure.
- Code: `api/internal/vectorstore/qdrant.go`, `qdrant_test.go`, `api/internal/platform/assistant.go`, `routes.go`, `tests/load/core-paths.js`.
- Repair: on vector search 404, confirm collection absence with a GET before returning empty vector hits. Retain errors if the collection exists or the check fails. The class filter and keyword path remain unchanged.
- Before: focused regression failed; k6 exited 1 with 33.28% failed requests and p95 1.26 s. After: focused vectorstore/platform tests passed, the real API was rebuilt, authenticated search succeeded, and the same k6 run exited 0: 760 requests, zero failures, p95 930.94 ms, 24.71 requests/s. Full `make check`, `make check-security` and E2E 5/5 also passed after the repair.
- Replay: `cd api && go test ./internal/vectorstore ./internal/platform -count=1`; from root run the k6 command in `reports/bench.md` against the running real Compose stack.
- Remaining risk: the 30-second run is a bounded local measurement; remote CI and longer-duration capacity testing remain unverified. Detailed evidence: `reports/automated/k6-search-repair-2026-12-04.md`.
