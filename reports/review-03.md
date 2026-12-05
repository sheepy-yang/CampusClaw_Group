# Review 03 — student review path end to end

- Date: 2026-12-04. Harness: AI code review, deliberately failing gateway regression, focused Go tests, and full Playwright E2E on a rebuilt Compose API image.
- Object and criterion: OpenSpec `2026-11-05-learning-state-review-path` and `2026-12-04-review-path-offline-output`; an evidence-bound review request should yield 3–5 valid steps, while unknown points remain rejected.
- Finding: `POST /api/v1/skills/review-path` returned `MODEL_OUTPUT_INVALID` in one of five E2E flows. The offline adapter emitted four steps without `knowledgePoint` or `detail`; the service correctly rejected the empty point. The independent Compose project ran in offline-demo mode.
- Code: `api/internal/gateway/llm.go`, `llm_test.go`, `api/internal/tutoring/model.go`, `service.go`, `web/e2e/tutoring.spec.ts`.
- Repair: decode the evidence-derived target from structured input and emit complete offline steps. Service output validation and E2E assertions were retained.
- Before: focused regression failed on an incomplete step; full E2E was 4 pass / 1 fail. After: focused gateway, tutoring and HTTP tests passed; rebuilt independent API image; full E2E was 5 pass / 0 fail. The real `.env` deployment also later passed all five E2E flows.
- Replay: from `api`, `go test ./internal/gateway ./internal/tutoring ./internal/httpserver -count=1`; from repository root with running Compose, `make e2e`.
- Remaining risk: real model output remains nondeterministic and is still subject to the same strict server validator. Detailed evidence: `reports/automated/review-path-e2e-2026-12-04.md`.
