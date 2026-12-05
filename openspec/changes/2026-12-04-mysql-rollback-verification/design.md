# Design: MySQL rollback verification

Use the existing `TEST_MYSQL_DSN` integration path with a dedicated database. Create a short lived database trigger that fails a designated index insert after the document upsert and old index delete. Verify the old document and index persist, the new index is absent, then remove the trigger and prove a valid update commits. The test must refuse a database name without a `_test` suffix and clean only its own records and trigger.
