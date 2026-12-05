# Design: database check

Reuse the `_test` MySQL integration database and `SQLPersistence.ensure`. Run initialization twice, inspect `information_schema` and EXPLAIN the document/index join with representative rows. Require indexed access on the index table, time the query, and expose a Make/CI entry that fails when the test database DSN is absent.
