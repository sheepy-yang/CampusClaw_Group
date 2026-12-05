# Tasks: coverage gate

- [x] 1. Add measured overall and critical package coverage thresholds and failure tests for the gate. Two gate unit tests cover exact-floor acceptance and below-floor/missing-metric rejection.
- [x] 2. Run the gate, connect it to `make check` and CI, and archive measured baseline and rationale. `make check-coverage` exited 0; `make check` already runs in CI and now depends on this gate. Remote CI remains unrun.
