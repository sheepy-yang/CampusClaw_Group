# Tasks: performance gate

- [x] 1. Add complete metrics and configurable latency, error and throughput thresholds with focused tests. Two tests cover all metrics and each failure gate.
- [x] 2. Execute the gate against Compose, integrate into CI, and archive mode-specific results. The independent offline Compose run passed all thresholds; CI now runs the same existing Make target after E2E. Remote CI remains unrun.
