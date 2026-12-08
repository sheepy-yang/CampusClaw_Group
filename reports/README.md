# Verification evidence

This directory stores only evidence produced by an actual run. Do not replace commands, screenshots, reviews, deployment URLs, user feedback, or measurements with generated examples.

## Current status — 2026-12-08

- `make check`: 24 strict OpenSpec changes, OpenAPI, Go tests/vet, frontend build/audit, Compose, environment regression, formatting and coverage. Latest working-tree log: [make-check-working-tree-20261208T150046Z.txt](automated/make-check-working-tree-20261208T150046Z.txt); it used pinned Go 1.27.4 in Docker, `PYTHON=python3`, the npm official registry, and temporarily excluded the ignored local `api/vendor/`. Commit SHA remains pending because Git commands are member-only.
- Playwright: 15/15 after the student feedback inbox integration and route repair; [green log](automated/e2e-full-after-student-feedback-route-fix-2026-12-08.txt). The preceding 13/15 run that exposed the missing `/student/feedback` route is retained as [red evidence](automated/e2e-full-after-student-feedback-repair-2026-12-08.txt). Remote CI later exposed a clean-database dependency in the feedback setup (`class-review` returned `skipped=true`, 14/15); the test now creates its own assignment and five graded submissions. Local 2-worker rerun is 15/15 ([CI-fix green log](automated/e2e-full-after-student-feedback-ci-fix-2026-12-08.txt)); remote rerun remains pending ([member-supplied red excerpt](automated/e2e-ci-feedback-skipped-red-2026-12-08.txt)).
- `make check-security`: exit 0; secret scan passed, API/MCP `govulncheck` found no vulnerabilities, and npm audit found 0 vulnerabilities. [Full log](automated/check-security-working-tree-20261208T150259Z.txt).
- PR #2: non-author approval and merge with four required checks green; PR #3: controlled required-check red → green experiment, still awaiting final review/merge. See [quality gate](quality-gate.md).
- Demo: `demo.mp4` is 2:58.6 with video and audio; metadata and 19 sampled frames were checked, not frame-by-frame. The sampled frames do not demonstrate every failure path or PR #3 red → green; see [verification record](human-evidence/demo-video-verification-2026-12-08.md).

## Automated gates

Run from the repository root:

```bash
make check
make check-security
```

`make check-security` runs the secret scan, API security package tests, API and MCP vulnerability checks, MCP tests, and the web dependency audit. For the scanner regression and evidence redaction checks, run `bash scripts/test-check-secrets.sh` and `python scripts/test_evidence_redaction.py`. Record failures as failures; the scanner prints matching file names only.

Save the complete terminal output under `reports/automated/` with the commit SHA and UTC timestamp in the filename. If the committer has not supplied a SHA because Git commands are member-only, label the file as a working-tree run and leave the SHA explicitly pending rather than inventing one.

## Performance

After `make up`, run:

```bash
docker run --rm -i grafana/k6:0.54.0 run - \
  -e BASE_URL=http://host.docker.internal:18088 \
  -e VUS=10 -e DURATION=30s \
  < tests/load/core-paths.js
```

Copy the unedited k6 output into `reports/performance/`. Record machine, network, model mode, VUs, duration, request count, failure rate, and latency percentiles. Do not claim a threshold until this run has completed.

## Human and external evidence

The following must be completed by group members:

- Pull request links and a non-author review for each member's module.
- A real red/green quality-gate run with the failing cause and fixing commit.
- A public deployment URL tested from a device outside the deployment network.
- Three real user feedback records, with consent and no unnecessary personal data.
- Screenshots of the deployed core paths and failure paths.

Current evidence mapping and gaps:

| Item | Current record | Status |
|---|---|---|
| Module review | PR #2 approval; [review 07](review-07.md) for 刘沛鑫's tutoring/MCP module; [review 08](review-08.md) for 杨瑾文's evaluation/queue module; content-production review in PR #2 and [review 06](review-06.md) | Partially complete: one integration PR, not three module-specific PRs |
| Red/green gate | PR #1 vulnerability red → green; PR #3 controlled required-check red → green in [quality gate](quality-gate.md) | Complete as recorded; PR #3 final review/merge pending |
| Public deployment and external-device test | No authentic record found | **PENDING** |
| Three real-user feedback sessions | No authentic record found; [template](human-evidence/template.md) remains pending | **PENDING** |
| Deployed core/failure screenshots | Local Compose screenshots exist under `human-evidence/`; no public-deployment set | **PENDING for deployed environment** |
| Human pedagogical approval | Demo-teacher confirmation and AI/script reviews exist; no independent teacher approval | **PENDING** |

Use `reports/human-evidence/template.md`; leave an item explicitly pending until authentic evidence exists. Do not convert the demo video's final summary slide into evidence for these pending items.

## 杨瑾文评测证据索引（2026-12-07 归档）

- `automated/yang-frontend-io-results-2026-12-07.{jsonl,md}`：24/24 前端同路径 HTTP 输入/输出（`TestFrontendIOSummary`，登录凭据已脱敏）。
- `automated/yang-llm-case-results-2026-12-07.{jsonl,md}` 与 `automated/yang-llm-test-cases-2026-12-07.jsonl`：78/78 测试条例执行（http-gateway，调 Chat 31）；重跑说明见 `automated/yang-llm-case-rerun-2026-12-07.md`。
- `automated/yang-llm-output-results-2026-12-07.{jsonl,md}`：6/6 调模型结果汇总（offline-demo 网关；真实网关证据见上条 78/78 与 `review-07.md`）。
- `automated/e2e-full-after-*-2026-12-07.txt`：各增量后的全量 Playwright 回归（nav 9 → replay 12 → layout 13 → student-feedback 15）。
- `human-evidence/`：browser-walkthrough、viz-overview、replay-fix、liu-cross-accept、student-feedback 五组截图与走查记录（红→绿对照含崩溃复现）。
- `review-08.md`：刘恺骐对杨瑾文评价与队列模块的交叉验收记录（2026-12-08）；后续学生反馈收件箱已接入 24 项 OpenSpec 门禁与 15/15 E2E。
- `checklist.md`：七类核查台账已于 2026-12-08 同步 24 项 strict、15/15 E2E、PR #2 人工审核与合并、PR #3 受控红→绿门禁实验及录屏核验结果。
- `demo-guide.md`：录屏指南与核验状态；`demo.mp4` 时长 2:58.6、1280×720、含音轨，按 10 秒采样 19 帧，未逐帧复核。抽样帧未实际展示跨班拒绝操作或 PR #3 红→绿；完整证据见 [demo-video-verification-2026-12-08.md](human-evidence/demo-video-verification-2026-12-08.md)。
