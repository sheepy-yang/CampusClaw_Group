# Verification evidence

This directory stores only evidence produced by an actual run. Do not replace commands, screenshots, reviews, deployment URLs, user feedback, or measurements with generated examples.

## Automated gates

Run from the repository root:

```bash
make check
make check-security
```

`make check-security` runs the secret scan, API security package tests, API and MCP vulnerability checks, MCP tests, and the web dependency audit. For the scanner regression and evidence redaction checks, run `bash scripts/test-check-secrets.sh` and `python scripts/test_evidence_redaction.py`. Record failures as failures; the scanner prints matching file names only.

Save the complete terminal output under `reports/automated/` with the commit SHA and UTC timestamp in the filename.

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

Use `reports/human-evidence/template.md`; leave an item explicitly pending until authentic evidence exists.

## 杨瑾文评测证据索引（2026-12-07 归档）

- `automated/yang-frontend-io-results-2026-12-07.{jsonl,md}`：24/24 前端同路径 HTTP 输入/输出（`TestFrontendIOSummary`，登录凭据已脱敏）。
- `automated/yang-llm-case-results-2026-12-07.{jsonl,md}` 与 `automated/yang-llm-test-cases-2026-12-07.jsonl`：78/78 测试条例执行（http-gateway，调 Chat 31）；重跑说明见 `automated/yang-llm-case-rerun-2026-12-07.md`。
- `automated/yang-llm-output-results-2026-12-07.{jsonl,md}`：6/6 调模型结果汇总（offline-demo 网关；真实网关证据见上条 78/78 与 `review-07.md`）。
- `automated/e2e-full-after-*-2026-12-07.txt`：各增量后的全量 Playwright 回归（nav 9 → replay 12 → layout 13）。
- `human-evidence/`：browser-walkthrough、viz-overview、replay-fix、liu-cross-accept 四组截图与走查记录（红→绿对照含崩溃复现）。
- `review-08.md`：刘恺骐对杨瑾文评价与队列模块的交叉验收记录（2026-12-08），最新全量门禁日志归档于 `automated/make-check-2026-12-08.txt`。
