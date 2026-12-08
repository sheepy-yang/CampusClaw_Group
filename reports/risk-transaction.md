# High-risk check: MySQL transaction rollback

- Date: 2026-12-04. Method: real MySQL 8.0, controlled `BEFORE INSERT` trigger failure during the index insert in `SQLPersistence.save`.
- Object: `api/internal/store/sql_persistence.go` document upsert, old index delete, new index insert, and commit; test in `api/internal/store/sql_rollback_integration_test.go`.
- Criterion: after a forced failure, old payload and old index remain, new index is absent; after removing the trigger, new payload and index commit and old index disappears.
- Safety: the test refuses a database name without `_test`; it ran against `campusclaw_test` inside the independent Compose project. It removes only its own trigger and records. No existing demonstration database or volume was deleted.
- Actual result: `go test ./internal/store -run '^TestMySQLDocumentIndexRollback$' -count=1 -v` in a Go container on the Compose network exited 0 with `PASS`. Status: **PASS**. The default no-DSN unit run skips this integration test by design.
- The same rollback test also passed in the final `make check-db` run against an isolated `_test` database on the real `.env` Compose MySQL server. The existing demonstration database was not used for the failure injection.
- CI: `.github/workflows/quality.yml` now creates `campusclaw_test` on the CI MySQL service and runs this test. Remote CI result: **NOT RUN**.
- **2026-12-08 后续说明：** 远程 CI 后来在 PR #2 与 PR #3 已绿灯运行通过，实际记录见 [quality-gate.md](quality-gate.md)。本页事务实测仍为本地历史证据，保留原实测环境、命令与结果，不将其改写为远程实测。
