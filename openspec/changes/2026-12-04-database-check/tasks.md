# Tasks: database check

- [x] 1. Add real MySQL schema, repeat initialization and indexed query checks on a representative isolated dataset. The dedicated `campusclaw_schema_test` database check passed with 500 indexed documents.
- [x] 2. Add and run `make check-db`, connect it to CI, and archive query evidence. `make check-db` exited 0 in a Go container on the isolated Compose network; remote CI has not run.
