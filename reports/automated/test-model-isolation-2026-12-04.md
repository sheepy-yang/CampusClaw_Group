# Test model isolation — 2026-12-04

- Before the change, `go test ./...` in `api` exited 1: `TestYangLLMOutputSummary` and `TestVirtualClassroomUsesConfirmedLessonDurableTaskAndIdempotency` attempted the configured external model gateway. The first test also wrote failed evaluation results to `docs/yang-evaluation/llm-output-results.md`.
- OpenSpec `2026-12-04-test-model-isolation` strict validation exited 0 before implementation.
- After isolating ordinary tests, `go test ./...` in `api` exited 0 with a workspace-local `GOCACHE` and the existing `.env` present. The summary was regenerated in `offline-demo` mode; its offline results are not evidence of real model behavior.
- One intervening `go test ./...` run failed before package setup because the sandbox could not read the user-level Go build cache. Repeating with a workspace-local `GOCACHE` resolved that environment error.
- With `CAMPUSCLAW_REAL_LLM_TEST=1` and a temporary process-local proxy, `go test ./internal/teaching -run '^TestYangLLMOutputSummary$' -count=1 -v` exited 0. It loaded seven non-empty local configuration keys, selected `http-gateway`, and wrote six passing cases with zero failures. This is a real gateway test, distinct from the ordinary offline suite.
- After that run, `scripts/check-secrets.sh` exited 0 and `python scripts/test_evidence_redaction.py` passed both tests. No credential values are recorded here.
