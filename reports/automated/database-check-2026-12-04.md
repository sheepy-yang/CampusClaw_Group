# MySQL schema and query check — 2026-12-04

- `make check-db` was executed inside a Go 1.27.3 Alpine container on the independent Compose network with DSNs for `campusclaw_test` and `campusclaw_schema_test`. It exited 0. Three real MySQL tests passed: persistence/idempotency, mid-transaction rollback, and schema/indexed query check.
- The schema test used the dedicated `campusclaw_schema_test` database, initialized it from empty, repeated initialization, and verified primary keys on four application tables plus `idx_document` on `app_document_indexes`.
- With 500 representative indexed documents, `EXPLAIN` showed `app_documents` access `ref` using `PRIMARY` and `app_document_indexes` access `eq_ref` using `PRIMARY`; neither showed `ALL`. The indexed list returned 500 rows in 4.884571 ms on this local environment.
- The Make gate refuses missing test DSNs, and the schema test refuses a database name other than `campusclaw_schema_test`. CI creates both isolated databases and invokes the same gate. Remote CI: **NOT RUN**.

## Recheck on the real `.env` Compose MySQL service

- Two separate test databases (`campusclaw_test` and `campusclaw_schema_test`) were created on the running default Compose MySQL server. Existing demonstration tables and volumes were not altered.
- `make check-db` in a Go container on `campusclaw-group_default`, with both test DSNs passed through process environment, exited 0. All three MySQL tests passed. EXPLAIN again showed `app_documents` `ref`/`PRIMARY` and `app_document_indexes` `eq_ref`/`PRIMARY`; 500-row indexed list took 6.652948 ms.
- Reproduction: create the two `_test` databases with the default Compose MySQL root account, then run `make check-db` in a Go 1.27.3 Alpine container on `campusclaw-group_default` with `TEST_MYSQL_DSN` and `TEST_MYSQL_SCHEMA_DSN` pointing to those databases. CI performs the same sequence on its disposable MySQL service.
