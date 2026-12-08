# Quality gate record — local runs, historical PRs and current rules (updated 2026-12-08)

## Current enforced main rules and PR #2

Saved GitHub API originals: [main rules](automated/main-rules-2026-12-08.json) and [PR #2 review](automated/pr-2-review-2026-12-08.json). Ruleset **28988876** requires a PR, one approving review, no non-fast-forward push, an up-to-date branch (`strict_required_status_checks_policy: true`), and successful `verify`, `security`, `containers`, `e2e` checks. The rule JSON establishes configuration, not a witnessed blocked merge. Bypass permissions have not been independently checked.

PR [#2](https://github.com/sheepy-yang/CampusClaw_Group/pull/2) received non-author `NEVERLANDlpx` APPROVED at 2026-12-08 10:44:30 Beijing time, then `sheepy-yang` merged it at 11:10:48. [Pre-merge run 47882364697](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47882364697) and [post-merge run 47976751863](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47976751863) are recorded as four-check green; the saved PR JSON directly lists the four pre-merge SUCCESS conclusions. The post-merge run number and result are a member-confirmed historical record, not fields in those two JSON files.

PR #1's failed [run 47509964531](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531) found GO-2026-6859 in Go 1.27.3. Go 1.27.4 repaired it, followed by green [run 47514276033](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033) and post-merge [run 47521205546](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47521205546). At that time there was no proven enforced branch rule or formal human approval; this is historical CI red/green evidence, **not** evidence of a blocked merge.

## PR #3: controlled required-check interception and recovery

This was an explicitly labelled, reversible gate experiment on [PR #3](https://github.com/sheepy-yang/CampusClaw_Group/pull/3), not a natural business defect. No business logic or gate setting was changed. The temporary `api/internal/auth/gate_interception_test.go` called `t.Fatal("CONTROLLED_GATE_EXPERIMENT: remove before final merge")`.

| Stage | Commit and observed checks | PR state and evidence |
|---|---|---|
| Red | `8265f4dd69b902db7ef544a8a6d9c5e6d1133040`; [run 48067749480](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/48067749480): required `verify` and `security` FAILURE (both job exit 2); `containers` and `e2e` SUCCESS. The [failure excerpt](automated/gate-red-failure.txt) identifies the controlled test in both failed jobs. | `mergeStateStatus=BLOCKED`, `reviewDecision=REVIEW_REQUIRED` in [red PR JSON](automated/gate-red-pr.json); [checks JSON](automated/gate-red-checks.json). [rules JSON](automated/gate-red-rules.json) lists both failures as required checks; the member also ran `gh pr checks 3 --required`. Both failed CI and missing approval were present. `BLOCKED` alone does not isolate which condition prevented merge. |
| Recovery | Temporary test removed; `1841f4c65075829c47efdb418d3c6f90dafb90ab`; [run 48069845211](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/48069845211): `verify`, `security`, `containers`, `e2e` all SUCCESS in [checks JSON](automated/gate-green-checks.json). | [Green PR JSON](automated/gate-green-pr.json) still shows `BLOCKED` and `REVIEW_REQUIRED`: the final PR has no approval and has not been merged. Member's `Test-Path` returned False and `git diff --name-only origin/main...HEAD` showed only README, report and support evidence; these two command outputs were reported, not saved in the listed JSON files. |

The experiment demonstrates a real required-check failure under the current rules and a green rerun after removing it. It does not independently establish that CI failure alone would have blocked an already-approved PR. The final non-author review and merge are pending. The completed chronology and remaining actions are in [gate-interception-plan.md](gate-interception-plan.md).

## PR #3 follow-up: student-feedback E2E clean-database failure

After the controlled gate experiment, the required `e2e` job found a natural test-setup defect: `web/e2e/feedback.spec.ts` generated a class review for seeded assignment `asg-subjective-1`, but a clean CI database had fewer than five effective submissions. The server correctly returned `skipped=true`; the test failed at `expect(review.skipped).toBeFalsy()` and finished 14/15, including an identical retry. The member supplied the [failure excerpt](automated/e2e-ci-feedback-skipped-red-2026-12-08.txt); run URL and commit SHA remain pending.

The test setup is now self-contained: it creates and publishes an assignment, submits it with five distinct demo students, polls each submission until `graded`, and only then requests the class review. A local full-suite run with CI's two-worker setting passed 15/15 ([green log](automated/e2e-full-after-student-feedback-ci-fix-2026-12-08.txt)). This is local green evidence only; the remote CI rerun and final PR #3 review/merge remain pending.

## PR #1 historical remote evidence status

| Item | Verifiable record | Limit |
|---|---|---|
| PR and merge | [#1](https://github.com/sheepy-yang/CampusClaw_Group/pull/1) | `sheepy-yang` / Jinwen Yang merged as `13f7d22762f9cb3c131f74c556400e4fe2b0be95` at 2026-12-05T12:43:50Z (北京时间 20:43:50) |
| First red CI | Commit `19690f1`, [run 47509964531](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531): verify, containers and e2e PASS; security FAIL | Security job detected GO-2026-6859 in Go 1.27.3 standard library; original failure details retained below |
| Fix | `33f6df5b596e4351d697d4f76d0950be78008289`: CI `verify`/`security` setup-go and API, Worker, MCP container build toolchains moved from Go 1.27.3 to 1.27.4 | Local and member-run security rechecks retained below |
| Post-fix remote CI | [Run 47514276033](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033), completed before merge: [verify](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033/job/145656203149), [security](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033/job/145656203283), [containers](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033/job/145656203302), [e2e](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033/job/145656203271) all **SUCCESS** | Actual four-job green result; individual completion timestamps not supplied |
| Post-merge `main` push CI | `quality.yml`, branch `main`, head `13f7d22762f9cb3c131f74c556400e4fe2b0be95`: [run 47521205546](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47521205546), conclusion **SUCCESS**, created 2026-12-05T12:43:53Z | This is a separate run after merge, not the pre-merge PR gate |
| PR #1 human PR review | `gh pr view` at that time: empty `reviewDecision`; only a Copilot quota-exhausted `COMMENTED` review, no human `APPROVED` record | Historical PR #1 observation only; PR #2 later has the non-author approval recorded above |
| Historical `main` protection query during PR #1 | Protection API returned HTTP 404; `rules/branches/main` returned `[]` | Historical observation only; current ruleset 28988876 is documented above |

The four jobs match `.github/workflows/quality.yml`. The member-provided GitHub CLI query confirms the four post-fix SUCCESS conclusions before merge. The CLI outputs for review and protection are negative evidence with the limits stated above; no screenshot is required. Earlier local failures and repairs in this file remain historical evidence.
> **Final 2026-12-05 update:** The real-model teacher delivery limitation recorded below was resolved and durable persistence verified. See [final targeted recheck](automated/final-recheck-2026-12-05.md). Earlier failures remain historical evidence.

| Gate | Actual exit and result | Evidence |
|---|---|---|
| `make verify` after `.env` initialization repair | 0, PASS | `reports/automated/env-initialization-2026-12-04.md` |
| Final `make check` with all nineteen OpenSpec change IDs, Go formatting, environment regression and coverage floors | 0, PASS | [Final recheck](automated/final-recheck-2026-12-05.md) |
| Final `make check-security` | 0, PASS after temporary proxy retry; API/MCP zero vulnerability findings at any depth, npm audit zero, secret scan pass | [Final dependency scan](automated/dependency-risk-final-2026-12-05.md) |
| `make check-db` on isolated MySQL test databases | 0, PASS: persistence, rollback and schema/query checks | `reports/automated/database-check-2026-12-04.md` |
| Targeted Redis recovery/persistence tests on isolated Redis logical DB 15 | 0, PASS: four named tests | This record |
| `make up`, `make smoke`, `make load-smoke` with repaired real `.env` | 0 each, PASS; performance gates met | `reports/verification.md`, `reports/bench.md` |
| Real-model `make e2e` before bounded retry | 1, FAIL: 4/5, intermittent `MODEL_OUTPUT_INVALID` on student review path | `reports/review-05.md` |
| Real-model `make e2e` after bounded retry and API rebuild | 0, PASS: 5/5 | `reports/review-05.md` |
| `E2E_BASE_URL=http://127.0.0.1:18188 make e2e` against independent offline stack | 0, PASS: 5/5 | `reports/automated/content-live-2026-12-04.md` |
| 30-second k6 core reads and search after Qdrant fix | 0, PASS: 760 requests, zero failures, p95 930.94 ms, 24.71 requests/s | `reports/automated/k6-search-repair-2026-12-04.md` |
| PR #1 first GitHub Actions run at `19690f1` | verify PASS; containers PASS; e2e PASS; security FAIL | [Failed security job](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531/job/145642741887?pr=1) |

The first `make check-security` attempt after later edits failed at a Go module metadata network timeout. A second full run with a process-local proxy exited 0; neither audit nor integrity checks were disabled. An earlier E2E run had a real `MODEL_OUTPUT_INVALID` failure and was repaired with a failing regression before the final 5/5 run. These failed runs remain documented in `reports/automated/acceptance-run-2026-12-04.md` and `reports/automated/review-path-e2e-2026-12-04.md`.

After the independent tests, the `campusclaw_acceptance` containers were stopped with `docker compose down` **without `-v`**; their volumes were retained. The ignored `.env.acceptance` file remains local and must not be committed. The real `.env` deployment remains running; ignored `.env.backup-2026-12-04` and `.env.backup-2026-12-05` backups remain local.

## CI wiring checked locally

`.github/workflows/quality.yml` triggers on pull requests and main pushes. Its quality job invokes `make check`, which includes OpenSpec, OpenAPI, Go tests/vet, frontend build/audit, Compose validation, formatting and coverage. Separate steps run race detection, Redis recovery and isolated MySQL checks. The security job invokes `make check-security`. Container and E2E jobs build the stack, run browser workflows, the bounded performance gate and k6. No `continue-on-error` was introduced. The first actual PR run is recorded below.

## PR #1 security gate: first red run and local patch

- PR: https://github.com/sheepy-yang/CampusClaw_Group/pull/1
- Failed CI job: https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531/job/145642741887?pr=1
- Failing commit: `19690f1`; verify **PASS**, containers **PASS**, e2e **PASS**, security **FAIL**.
- Failure: `govulncheck` found **GO-2026-6859**, an HTTP/1 server crash from a `MaxBytesReader` header race in standard-library `net/http@go1.27.3`. Fixed in `net/http@go1.27.4`. `govulncheck` exited 3, `make check-security` failed, and the Actions job exited 2. [Official advisory](https://pkg.go.dev/vuln/GO-2026-6859).
- Cause: local scans ran with Go 1.27.4 while the PR workflow's `verify` and `security` setup-go steps still selected 1.27.3. The API, Worker and MCP Dockerfiles also built with 1.27.3.
- Fix: those two CI setup-go steps and three Dockerfile build stages now select Go 1.27.4. Active version requirements in README, REQUIREMENTS, dependency documentation and OpenSpec config were aligned. Compose has no Go version override. `api/go.mod` (Go 1.26.0) and `mcp-teaching-tools/go.mod` (Go 1.24.2) retain their minimum language versions. No module dependency was upgraded, and govulncheck remains enabled.
- Local verification on 2026-12-05: OpenSpec strict validation of `2026-12-05-go-toolchain-security` exited 0. `go version` returned `go1.27.4 windows/amd64`. API and MCP `go test ./...`, `go vet ./...`, and `govulncheck@v1.9.0 ./...` exited 0; both scans reported `No vulnerabilities found.` `docker compose config --quiet` exited 0. `docker compose build api worker mcp` exited 0 after a temporary local proxy retry and built all three images from `golang:1.27.4-alpine`.
- Local full `make check-security`: **not completed**. The local WSL Bash environment lacked `rg`; `scripts/check-secrets.sh` stopped with ripgrep exit 127 before the other checks. This is an environment limitation, not a green gate result. CI installs ripgrep before running the gate.
- Subsequent human-run full security gate on 2026-12-05: the project member ran `& 'D:\git\Git\bin\bash.exe' -c 'make check-security'` from local PowerShell and reported **PASS**. The secret scan, API security and authorization tests, and MCP unit tests passed; API and MCP govulncheck each reported `No vulnerabilities found`; npm audit reported `found 0 vulnerabilities`. This real Git Bash run resolves the earlier local tooling gap while retaining the failed WSL attempt above as history.
- Historical note: when this section was first written, post-fix remote CI, branch protection and human review were pending and the merge had not been recorded. The later CLI findings are recorded in the table above; the original local failure and repair chronology remains unchanged.
