# Review 02 — ordinary test/model isolation

- Date: 2026-12-04. Harness: AI diagnosis of an actual full API test failure, targeted Go regression and explicit real gateway evaluation.
- Object and criterion: OpenSpec `2026-12-04-test-model-isolation`; ordinary tests must use deterministic model behavior while real model assessment requires explicit opt-in.
- Finding: `TestYangLLMOutputSummary` loaded the local `.env` during ordinary `go test ./...`, called the external gateway and rewrote evaluation evidence on failure. The virtual classroom test also inherited real model settings.
- Code: `api/internal/teaching/llm_output_summary_test.go`, `pipeline_test.go`, `docs/yang-evaluation/llm-output-results.md`.
- Repair: ordinary tests use the offline adapter; gateway evaluation loads `.env` only with `CAMPUSCLAW_REAL_LLM_TEST=1`; the pipeline test clears gateway variables within test scope.
- Before: full API `go test ./...` exited 1 on external model failures. After: full API suite exited 0 with the local `.env` present. A separate targeted real gateway run exited 0 with six passing and zero failing evaluation cases. The offline result is not represented as real model evidence.
- Replay: from `api`, `go test ./...`; for explicit real evaluation, set `CAMPUSCLAW_REAL_LLM_TEST=1` in the current process and run `go test ./internal/teaching -run '^TestYangLLMOutputSummary$' -count=1 -v`.
- Remaining risk: real model behavior can vary; the six-case result is a point-in-time evaluation. Detailed evidence: `reports/automated/test-model-isolation-2026-12-04.md`.
