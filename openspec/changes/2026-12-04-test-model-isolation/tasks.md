# Tasks: test model isolation

- [x] 1. Make ordinary API tests independent of `.env` and real gateway settings; `go test ./...` exited 0 with the configured local `.env` present, and the generated model summary reports `offline-demo`.
- [x] 2. Verify explicit real gateway mode and document its command and results separately. The targeted real gateway test exited 0 with 6 pass / 0 fail; subsequent secret and redaction checks passed. See `reports/automated/test-model-isolation-2026-12-04.md`.
