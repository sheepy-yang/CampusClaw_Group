# Bounded performance gate — 2026-12-04
> **Final 2026-12-05 update:** The real-model teacher delivery limitation recorded below was resolved and durable persistence verified. See [final targeted recheck](automated/final-recheck-2026-12-05.md). Earlier failures remain historical evidence.

- Environment: local Windows host and independent Docker Compose project `campusclaw_acceptance`, exposed at `127.0.0.1:18188`; `APP_ENV=local`, no model gateway keys in its `.env.acceptance`, so this is an **offline demo** result. The measured paths are `/health` (one in five requests) and authenticated class material listing (four in five). No model generation path was measured.
- Command from repository root: `python scripts/load-smoke.py --base-url http://127.0.0.1:18188`.
- Actual result: exit 0; 100 requests, 100 successes, zero failures, failure rate 0, concurrency 10, measured batch duration 0.081 s, throughput 1240.51 requests/s. Latency: mean 6.03 ms, p50 5.20 ms, p95 10.94 ms, p99 15.89 ms, max 24.90 ms.
- Gate: p95 at most 1500 ms, failure rate at most 1%, throughput at least 20 requests/s. All three passed. The small local batch is a smoke gate, not a capacity claim or real model performance estimate.
- `python scripts/test_load_smoke.py` passed two test methods, including independent failures of each threshold. CI runs `make load-smoke` after full E2E; remote CI result is **NOT RUN**.
- **2026-12-08 后续说明：** 远程 CI 后来在 PR #2 与 PR #3 已绿灯运行通过，实际记录见 [quality-gate.md](quality-gate.md)。本页性能数字仍为本地历史测量，保留原数字，不改写为远程 CI 性能结果。

## Real `.env` deployment, read-only load path

- The default Compose deployment used the repaired real `.env` with model gateway settings configured, but this load script still measured only health and authenticated material-list reads. These numbers are **not model inference throughput**.
- `make load-smoke` exited 0: 100 requests, 100 successes, zero failures, concurrency 10, duration 0.084 s, throughput 1185.40 requests/s; mean 6.92 ms, p50 5.34 ms, p95 18.98 ms, p99 26.04 ms, max 27.67 ms. All three configured gates passed.
- Final run after the review-path API rebuild: `make load-smoke` exit 0; 100/100 successes, 0 failures, duration 0.086 s, throughput 1161.24 requests/s; mean 6.84 ms, p50 3.69 ms, p95 22.43 ms, p99 25.05 ms, max 28.02 ms. All three gates passed. This still measures read-only endpoints, not model inference.

## Final post-persistence-fix read-path run, 2026-12-05

- `make load-smoke` on the corrected real `.env` Compose stack exited 0: 100 requests, 100 successes, zero failures, concurrency 10, duration 0.111 s, throughput 900.51 requests/s. Mean 8.11 ms, p50 6.95 ms, p95 14.71 ms, p99 27.77 ms, maximum 28.10 ms. The p95, failure-rate and minimum-throughput gates all passed.
- The measured paths remain health and authenticated material listing. This is **not** generative model inference throughput; the earlier k6 result below is a separate 30-second core-read/search scenario. [Final gate log](automated/final-recheck-2026-12-05.md).

## k6 materials, assignments and search

- Command from repository root: `Get-Content -Raw tests/load/core-paths.js | docker run --rm -i -e BASE_URL=http://host.docker.internal:18088 -e VUS=10 -e DURATION=30s -e MIN_RPS=20 grafana/k6:0.54.0 run -` (PowerShell). It uses 10 VUs for 30 seconds and checks authenticated material listing, assignment listing and class-scoped search.
- Initial run: **FAIL**, exit 1. All 217 search checks failed because a fresh Qdrant collection did not exist; 33.28% HTTP failures, p95 1.26 s, throughput 21.15 requests/s. See [failure and repair evidence](automated/k6-search-repair-2026-12-04.md).
- After a focused Qdrant fix and API rebuild: **PASS**, exit 0. 760 requests, 253 iterations, zero failed requests, 1013/1013 checks passed; average 235.32 ms, p95 930.94 ms (<1000 ms), throughput 24.71 requests/s (>20). Search used real gateway embeddings configured in the real `.env`; no generative model throughput claim is made.
