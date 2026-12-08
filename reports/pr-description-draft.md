# Integrate 14 validated engineering closeout changes

> 历史草稿，已被 PR #2／PR #3 的实际记录取代；当前状态见 [quality-gate.md](quality-gate.md)（2026-12-08 状态提示）。以下原文保留，不代表当前远程门禁状态。

## 范围与流程说明

本 PR 将 14 项已完成 strict validation 的工程收尾 OpenSpec change 集成提交。工作最初集中在 `change/2026-12-04-secret-scan-evidence` 单一分支，偏离项目建议的每 change 独立分支流程；请非作者组员按下方每项规约逐一交叉审核。此处没有声称曾存在 14 个独立 PR、远程审核或 CI 结果。

| 能力 | Requirement / 主要 Scenario | 实现与证据 |
|---|---|---|
| `2026-12-04-ci-format-gate` | Formatting is mandatory / Unformatted Go file | `Makefile`；`reports/automated/format-gate-2026-12-04.md` |
| `2026-12-04-content-citation-prompt` | Model receives copyable immutable citations、Choice answer matches cited source | `api/internal/agent/content_gateway.go`；`reports/review-06.md` |
| `2026-12-04-coverage-gate` | Automatic coverage floors / meets、misses | `scripts/check_coverage.py`；`reports/automated/coverage-baseline-2026-12-04.md` |
| `2026-12-04-database-check` | Repeatable database structure and indexed reads / empty DB、indexed list | `api/internal/store/sql_schema_integration_test.go`；`reports/automated/database-check-2026-12-04.md` |
| `2026-12-04-dependency-risk-audit` | Report residual dependency findings accurately / path、patch、Go minimum | `api/go.mod`、`api/go.sum`；三份 dependency-risk 扫描记录 |
| `2026-12-04-empty-vector-collection-search` | Safe search before collection initialization / missing、existing but broken | `api/internal/vectorstore/qdrant.go`；`reports/review-04.md` |
| `2026-12-04-env-initialization` | Preserve and complete existing local configuration / older env、DSN ampersand、bad DSN rejection | `scripts/fill-env-defaults.sh`、`api/internal/config/config.go`；`reports/review-06.md` |
| `2026-12-04-mysql-rollback-verification` | Atomic document and index update / injected failure、later commit | `api/internal/store/sql_rollback_integration_test.go`；`reports/risk-transaction.md` |
| `2026-12-04-performance-gate` | Complete bounded load metrics / pass、any failure | `scripts/load-smoke.py`、`tests/load/core-paths.js`；`reports/bench.md` |
| `2026-12-04-review-path-invalid-retry` | Bounded retry of invalid model output / valid second、both invalid、dependency failure | `api/internal/tutoring/service.go`；`reports/review-05.md` |
| `2026-12-04-review-path-offline-output` | Evidence-bound demo output / target、no target | `api/internal/gateway/llm.go`；`reports/review-03.md` |
| `2026-12-04-secret-scan-evidence` | Accurate secret detection、Sanitized smoke evidence | `scripts/check-secrets.sh`、脱敏生成器；`reports/review-01.md` |
| `2026-12-04-seed-material-integrity` | Grounded demo material / seed material used for production | `api/internal/store/memory.go`；`reports/automated/content-live-2026-12-04.md` |
| `2026-12-04-test-model-isolation` | Deterministic ordinary tests、Explicit real model evaluation | `api/internal/teaching/llm_output_summary_test.go`；`reports/review-02.md` |

完整函数、测试、Scenario 和路径矩阵：[change-map.md](change-map.md)。

## 本地验证（已执行，2026-12-05 最终复核）

- `make check` 退出码 0：包含 `make verify`、19 项 OpenSpec strict（14 项新增 + 5 项既有）、OpenAPI、API/MCP Go 测试与 vet、前端构建/审计、格式、覆盖率、Compose 配置。
- `make check-security` 临时代理重试后退出码 0；API/MCP 最终漏洞扫描均无发现、前端审计 0、密钥扫描通过。升级前 49 项依赖图发现与修复过程保留在报告，不能说“此前从无漏洞”。
- 独立 `_test` 数据库 `make check-db` 退出码 0；真实事务回滚、结构、索引和 EXPLAIN 通过。
- `make smoke` 退出码 0；完整 Playwright E2E 5/5；`make load-smoke` 100/100、零失败、P95 14.71 ms、900.51 requests/s，全部阈值通过。性能结果是读取路径，不是模型生成吞吐量。
- 真实模型教师内容四项通过正常 demo 流程，并在 API/Worker 重启后持久存在。命题有一次 `ANSWER_NOT_GROUNDED` 被拒，随后通过正常修订接口依据不变引用修正；测试教师的确认不代表真人教学语义认可。
- 历史失败、修复前后和限制见 `reports/automated/`、`reports/review-01.md` 至 `review-06.md`。本地结果不冒充远程 CI。

## 请求交叉审核

请至少一名非作者组员依 [commit-review-guide.md](commit-review-guide.md) 核查 14 项规约→代码→断言、鉴权/跨班/答案隐藏、模型引用与失败路径、MySQL/Redis、依赖漏洞、脱敏证据、README/CI 一致性。请记录具体意见和修复提交。真人教师还需核对演示教学内容的语义质量。

## 远程门禁（提交人填写真实值）

- PR URL：**待创建**。
- 最终提交 SHA：**待产生**。
- `quality` 的 `verify`、`security`、`containers`、`e2e` 四个 job：**NOT RUN**，以 PR Checks 页最终 SHA 为准。
- main 分支保护、非作者批准、讨论解决：**NOT RUN / 待人工确认**。
- 如做回归测试先红后绿重演：分别填写真实 RED/GREEN run URL、SHA、失败断言与修复提交；此为本次重新执行，不能归为历史远程事件。

合入与 OpenSpec 归档须在上述远程门禁和人工审核实际通过后由项目成员完成。本 PR 不包含真实 `.env`、备份、数据卷、构建产物或原始敏感日志。
