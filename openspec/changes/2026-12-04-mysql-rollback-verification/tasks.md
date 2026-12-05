# Tasks: MySQL rollback verification

- [x] 1. Add a real MySQL failure injection test in an isolated database and verify rollback plus later commit. `TestMySQLDocumentIndexRollback` passed against `campusclaw_test` in the independent Compose MySQL service.
- [x] 2. Run the test locally, connect it to CI, and archive transaction evidence. The isolated MySQL test exited 0; the CI workflow now creates a separate `_test` database and runs the focused test. Remote CI has not run.
