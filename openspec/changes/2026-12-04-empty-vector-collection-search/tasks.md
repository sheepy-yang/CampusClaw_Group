# Tasks: empty vector collection search

- [x] 1. Reproduce the absent collection failure, then allow empty vector hits only when collection absence is confirmed. The new test failed on `qdrant returned HTTP 404` before the fix and passed afterward; an existing collection with a broken search still returns an error.
- [x] 2. Rebuild the real API service, rerun search and full k6 thresholds, and archive before/after evidence. Authenticated search succeeded after rebuild; 30-second k6 exited 0 with all four checks and all three thresholds passing.
