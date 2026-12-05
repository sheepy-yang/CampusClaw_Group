# Tasks: invalid review output retry

- [x] 1. Add a failing focused test for invalid-then-valid and invalid-twice outputs, then add the bounded service retry without weakening validation. The new test first failed with one call and later passed; focused tutoring, HTTP and gateway suites passed.
- [x] 2. Run focused and full regression, rebuild the real API, run bounded live review and E2E checks, and archive actual results. Focused suites and `make check` passed; the rebuilt real API's complete Playwright E2E passed 5/5 after the earlier 4/5 failure. See `reports/review-05.md`.
