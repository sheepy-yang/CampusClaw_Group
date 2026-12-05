# Tasks: offline review path

- [x] 1. Reproduce the invalid offline review output in a focused test, then repair the adapter while retaining service validation. The new regression failed before the change on a step missing `knowledgePoint` and `detail`; it and the focused tutoring, HTTP, and gateway suites passed afterward.
- [x] 2. Rebuild the Compose service and pass focused tutoring, HTTP, and complete Playwright E2E checks; archive before/after evidence. The independent API image was rebuilt, focused Go suites passed, and all five Playwright E2E cases passed.
