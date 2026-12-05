# Tasks: dependency risk audit

- [x] 1. Inventory actual vulnerability IDs, modules, fixed versions, severity availability and call-path depth; archive the result without secrets. Source-mode JSON found 49 findings: 0 called-symbol paths, 4 imported-package-only and 45 required-module-only; see `reports/automated/dependency-risk-2026-12-04.md`.
- [x] 2. Apply compatible fixed versions, verify modules and regression, and update the checklist with residual risk. Final API and MCP govulncheck found zero vulnerabilities; see `reports/automated/dependency-risk-final-2026-12-05.md`.
