# 人工提交、集成 PR 与交叉审核操作指南（2026-12-05）

> 历史草稿，已被 PR #2／PR #3 的实际记录取代；当前状态见 [quality-gate.md](quality-gate.md)（2026-12-08 状态提示）。以下原文保留，不代表当前远程门禁状态。

**执行者：项目成员。Agent 未运行任何 Git/GitHub 命令。** 当前分支由提交人报告为 `change/2026-12-04-secret-scan-evidence`；本指南依据其完整 `git status --short --untracked-files=all`、本地源码/规约/CI 和[逐项对应表](change-map.md)。14 项 change 已集中在一个工作区，属于相对 `CONTRIBUTING.md` 的流程偏差。先让小组同意以一个集成 PR 逐项审查；不得补造不存在的独立分支或审核记录。

## 0. 开始前（PowerShell，均由成员执行）

```powershell
git branch --show-current
git status --short --untracked-files=all
git diff --name-status
git diff --cached --name-status
git diff --check
git diff -- Makefile .github/workflows/quality.yml README.md .gitignore
```

确认仍在上述 change 分支；若暂存区已有内容，先查明归属，不能直接开始下一组。`git diff --name-status` 的先前粘贴只到 `deploy.sh`，所以以完整 `status` 和成员重新执行的 diff 为准。每组的 OpenSpec 目录必须四文件同组暂存。执行每个 `git add` 后都运行：

```powershell
git diff --cached --name-status
git diff --cached --check
git diff --cached --stat
git status --short
```

逐项比对本指南的预期路径。遇到文件同时有不属于该组的 hunk，成员用 `git add -p -- <路径>` 手动选择，或把相关两组合并；不得按文件名猜测并整文件误暂存。提交后再确认 `git diff --cached --name-status` 为空。下面七组的顺序是建议顺序，最终以人工 diff 和小组审核决定。

## 1. 密钥扫描和脱敏

- OpenSpec：`2026-12-04-secret-scan-evidence`。Requirement `Accurate secret detection` 的运行时赋值、字面凭据、扫描器故障三个 Scenario；`Sanitized smoke evidence` 的登录成功/失败、历史令牌、部署冒烟、前端自定义断言五个 Scenario。
- 文件：四份 OpenSpec 文件；`scripts/check-secrets.sh`、`scripts/test-check-secrets.sh`、`scripts/redact_evidence.py`、`scripts/test_evidence_redaction.py`、`scripts/yang_frontend_io_smoke.py`、`scripts/yang-frontend-io-smoke.sh`、`api/internal/teaching/frontend_io_summary_test.go`、`deploy.sh`、`docs/yang-evaluation/frontend-io-results.jsonl`、`docs/yang-evaluation/frontend-io-results.md`。共享 `Makefile` 延至组 7。

```powershell
git add -- openspec/changes/2026-12-04-secret-scan-evidence
git add -- scripts/check-secrets.sh scripts/test-check-secrets.sh scripts/redact_evidence.py scripts/test_evidence_redaction.py scripts/yang_frontend_io_smoke.py scripts/yang-frontend-io-smoke.sh api/internal/teaching/frontend_io_summary_test.go deploy.sh docs/yang-evaluation/frontend-io-results.jsonl docs/yang-evaluation/frontend-io-results.md
git diff --cached --name-status
git diff --cached --check
git diff --cached -- scripts/check-secrets.sh api/internal/teaching/frontend_io_summary_test.go deploy.sh
git commit -m "fix(security): scan literal secrets and redact login evidence" -m "OpenSpec 2026-12-04-secret-scan-evidence: Accurate secret detection and Sanitized smoke evidence scenarios; see reports/review-01.md."
```

验证：`bash scripts/test-check-secrets.sh`、`python scripts/test_evidence_redaction.py`、`bash scripts/check-secrets.sh`、`make smoke`（Git Bash）。审核证据：`reports/review-01.md`、`reports/automated/secret-scan-baseline-2026-12-04.md`。历史失败必须原样保留。

## 2. 环境 DSN 和普通测试模型隔离

- OpenSpec：`2026-12-04-env-initialization` 的旧 `.env`、`&`、已知坏 DSN、拒绝无效 DSN 四个 Scenario；`2026-12-04-test-model-isolation` 的普通测试和显式真实评估两个 Scenario。
- 文件：两个 change 各四份；`scripts/fill-env-defaults.sh`、`scripts/test-fill-env-defaults.sh`、`api/internal/config/config.go`、`config_test.go`、`api/internal/teaching/llm_output_summary_test.go`、`pipeline_test.go`、`docs/yang-evaluation/llm-output-results.jsonl`、`.md`。`llm_output_summary_test.go` 的 gofmt 与模型隔离一起整文件暂存；`Makefile` 延至组 7。`.env`、`.env.acceptance` 和备份绝不暂存。

```powershell
git add -- openspec/changes/2026-12-04-env-initialization openspec/changes/2026-12-04-test-model-isolation
git add -- scripts/fill-env-defaults.sh scripts/test-fill-env-defaults.sh api/internal/config/config.go api/internal/config/config_test.go api/internal/teaching/llm_output_summary_test.go api/internal/teaching/pipeline_test.go docs/yang-evaluation/llm-output-results.jsonl docs/yang-evaluation/llm-output-results.md
git diff --cached --name-status
git diff --cached --check
git diff --cached -- api/internal/config/config.go api/internal/teaching/llm_output_summary_test.go
git commit -m "fix(config): validate MySQL DSN and isolate ordinary model tests" -m "OpenSpec 2026-12-04-env-initialization and 2026-12-04-test-model-isolation: preserve local values, reject malformed DSNs, and opt in to real gateway evaluation; see reports/review-02.md and review-06.md."
```

验证：`bash scripts/test-fill-env-defaults.sh`；在 `api` 执行 `go test ./internal/config ./internal/teaching -count=1`；真实模型专项只在明确授权环境单独执行。审核证据：`reports/review-02.md`、`review-06.md`、`reports/automated/env-initialization-2026-12-04.md`、`test-model-isolation-2026-12-04.md`。

## 3. 学生复习路径两个修复

- OpenSpec：`2026-12-04-review-path-offline-output`（目标存在/缺失）；`2026-12-04-review-path-invalid-retry`（第二次有效、两次无效、依赖不可用）。两项同属复习路径，适合一个提交。
- 文件：两个 change 各四份；`api/internal/gateway/llm.go`、`llm_test.go`、`api/internal/tutoring/service.go`、`service_test.go`。现有 `web/e2e/tutoring.spec.ts` 未修改，不暂存。

```powershell
git add -- openspec/changes/2026-12-04-review-path-offline-output openspec/changes/2026-12-04-review-path-invalid-retry
git add -- api/internal/gateway/llm.go api/internal/gateway/llm_test.go api/internal/tutoring/service.go api/internal/tutoring/service_test.go
git diff --cached --name-status
git diff --cached --check
git diff --cached -- api/internal/gateway/llm.go api/internal/tutoring/service.go
git commit -m "fix(tutoring): ground offline review steps and bound invalid-output retry" -m "OpenSpec 2026-12-04-review-path-offline-output and 2026-12-04-review-path-invalid-retry: complete evidence-bound steps and retry once without weakening validation; see reports/review-03.md and review-05.md."
```

验证：`cd api; go test ./internal/gateway ./internal/tutoring ./internal/httpserver -count=1; cd ..`；启动 Compose 后 `make e2e`。审核证据：`reports/review-03.md`、`review-05.md`、`reports/automated/review-path-e2e-2026-12-04.md`。

## 4. 教师引用、种子讲义和空 Qdrant 集合

- OpenSpec：`2026-12-04-seed-material-integrity`（讲义 chunk 范围），`2026-12-04-content-citation-prompt`（可复制完整引用、选项与引用一致），`2026-12-04-empty-vector-collection-search`（集合缺失与已有集合故障）。Qdrant 修复服务通用搜索，不冒充内容引用来源。
- 文件：三个 change 各四份；`api/internal/store/memory.go`、`memory_test.go`、`api/internal/agent/content_gateway.go`、`content_production_test.go`、`api/internal/vectorstore/qdrant.go`、`qdrant_test.go`、`scripts/verify-teacher-revision.py`、`scripts/verify-teacher-live.py`。`memory.go` 的 gofmt 随种子修复整文件暂存。

```powershell
git add -- openspec/changes/2026-12-04-seed-material-integrity openspec/changes/2026-12-04-content-citation-prompt openspec/changes/2026-12-04-empty-vector-collection-search
git add -- api/internal/store/memory.go api/internal/store/memory_test.go api/internal/agent/content_gateway.go api/internal/agent/content_production_test.go api/internal/vectorstore/qdrant.go api/internal/vectorstore/qdrant_test.go scripts/verify-teacher-revision.py scripts/verify-teacher-live.py
git diff --cached --name-status
git diff --cached --check
git diff --cached -- api/internal/store/memory.go api/internal/agent/content_gateway.go api/internal/vectorstore/qdrant.go
git commit -m "fix(content): ground teacher citations and handle empty vector search" -m "OpenSpec 2026-12-04-seed-material-integrity, 2026-12-04-content-citation-prompt, and 2026-12-04-empty-vector-collection-search: immutable source ranges, exact citations, and absent-collection search; see reports/review-04.md and review-06.md."
```

验证：`cd api; go test ./internal/store ./internal/agent ./internal/content ./internal/vectorstore ./internal/platform -count=1; cd ..`；真实模型四项闭环和重启持久性已有历史实测，提交阶段可做只读 `verify-teacher-live.py --verify-only`，避免额外模型费用。审核证据：`reports/review-04.md`、`review-06.md`、`reports/automated/content-live-2026-12-04.md`、`final-recheck-2026-12-05.md`。

## 5. MySQL 回滚和结构/查询计划

- OpenSpec：`2026-12-04-mysql-rollback-verification`（中途故障、故障解除）；`2026-12-04-database-check`（空库重复初始化、代表性索引查询）。两者复用既有 `sql_persistence.go`，一起提交。
- 文件：两个 change 各四份；`api/internal/store/sql_rollback_integration_test.go`、`sql_schema_integration_test.go`。后者的 gofmt 同组。共享 `Makefile`/CI 延至组 7。

```powershell
git add -- openspec/changes/2026-12-04-mysql-rollback-verification openspec/changes/2026-12-04-database-check
git add -- api/internal/store/sql_rollback_integration_test.go api/internal/store/sql_schema_integration_test.go
git diff --cached --name-status
git diff --cached --check
git diff --cached -- api/internal/store/sql_rollback_integration_test.go api/internal/store/sql_schema_integration_test.go
git commit -m "test(mysql): verify rollback, repeatable schema, and indexed reads" -m "OpenSpec 2026-12-04-mysql-rollback-verification and 2026-12-04-database-check: partial write rollback and indexed query scenarios on isolated test databases; see reports/risk-transaction.md."
```

验证：仅在 `campusclaw_test` 和 `campusclaw_schema_test` 配置 `TEST_MYSQL_DSN` / `TEST_MYSQL_SCHEMA_DSN` 后执行 `make check-db`；不得指向演示库。审核证据：`reports/risk-transaction.md`、`reports/automated/database-check-2026-12-04.md`。

## 6. 覆盖率、性能、格式和依赖审计

- OpenSpec：`2026-12-04-coverage-gate`（达到/低于阈值）、`2026-12-04-performance-gate`（通过/任一失败）、`2026-12-04-ci-format-gate`（未格式化文件）、`2026-12-04-dependency-risk-audit`（路径可达性、修复版本、Go 最低版本）。这些是质量门禁；公共 Makefile/CI 最终提交。
- 文件：四个 change 各四份；`api/go.mod`、`api/go.sum`、`api/internal/teaching/evaluation_http_test.go`（格式），`scripts/check_coverage.py`、`test_check_coverage.py`、`load-smoke.py`、`test_load_smoke.py`、`summarize-govuln.py`、`tests/load/core-paths.js`、`docs/performance-verification.md`。其他三个格式化文件已按功能分配至组 2、4、5。

```powershell
git add -- openspec/changes/2026-12-04-coverage-gate openspec/changes/2026-12-04-performance-gate openspec/changes/2026-12-04-ci-format-gate openspec/changes/2026-12-04-dependency-risk-audit
git add -- api/go.mod api/go.sum api/internal/teaching/evaluation_http_test.go scripts/check_coverage.py scripts/test_check_coverage.py scripts/load-smoke.py scripts/test_load_smoke.py scripts/summarize-govuln.py tests/load/core-paths.js docs/performance-verification.md
git diff --cached --name-status
git diff --cached --check
git diff --cached -- api/go.mod api/go.sum scripts/check_coverage.py scripts/load-smoke.py tests/load/core-paths.js
git commit -m "build(quality): enforce coverage, format, performance, and dependency gates" -m "OpenSpec 2026-12-04-coverage-gate, performance-gate, ci-format-gate, dependency-risk-audit: measurable failing thresholds and fixed dependencies; see reports/quality-gate.md and bench.md."
```

验证：`go mod verify`（`api`）；`python scripts/test_check_coverage.py`、`python scripts/test_load_smoke.py`；`make check-format`、`make check-coverage`、`make check-security`、`make load-smoke`（需服务运行）。审核证据：`reports/automated/coverage-baseline-2026-12-04.md`、`format-gate-2026-12-04.md`、三份 dependency-risk 记录和 `reports/bench.md`。

## 7. 公共接线、说明和全部真实验收证据

- 范围：`.github/workflows/quality.yml` 的 `verify/security/containers/e2e` jobs；`Makefile` 的全部 CHANGE_IDS 和门禁依赖；`.gitignore`；`README.md`、`reports/README.md`；`reports/` 全部本轮真实记录，包括 `change-map.md` 与本指南。四个共享配置/说明文件在人工核对补丁后**整文件**暂存，无需强行切片；若 diff 含无关改动，改用 `git add -p`。
- `reports/` 预期包括：`automated/` 下 14 份日期记录；根目录 `bench.md`、`change-map.md`、`checklist.md`、`commit-review-guide.md`、`quality-gate.md`、`verification.md`、`review-01.md` 至 `review-06.md`、`risk-authz.md`、`risk-concurrency.md`、`risk-transaction.md`，以及已修改的 `reports/README.md`。以提交人最终 `git status` 为准，不要悄悄增加原始日志。

`git add -- reports` 的本轮预期新增/修改文件完整清单：

```text
reports/README.md
reports/automated/acceptance-run-2026-12-04.md
reports/automated/content-live-2026-12-04.md
reports/automated/coverage-baseline-2026-12-04.md
reports/automated/database-check-2026-12-04.md
reports/automated/dependency-risk-2026-12-04.md
reports/automated/dependency-risk-after-2026-12-04.md
reports/automated/dependency-risk-final-2026-12-05.md
reports/automated/env-initialization-2026-12-04.md
reports/automated/final-recheck-2026-12-05.md
reports/automated/format-gate-2026-12-04.md
reports/automated/k6-search-repair-2026-12-04.md
reports/automated/review-path-e2e-2026-12-04.md
reports/automated/secret-scan-baseline-2026-12-04.md
reports/automated/test-model-isolation-2026-12-04.md
reports/bench.md
reports/change-map.md
reports/checklist.md
reports/commit-review-guide.md
reports/pr-description-draft.md
reports/quality-gate.md
reports/review-01.md
reports/review-02.md
reports/review-03.md
reports/review-04.md
reports/review-05.md
reports/review-06.md
reports/risk-authz.md
reports/risk-concurrency.md
reports/risk-transaction.md
reports/verification.md
```

`reports/human-evidence/template.md` 是既有未修改模板，不在本轮待提交 status 中。若它或其他文件意外出现在暂存区，先核对原因。

```powershell
git add -- .github/workflows/quality.yml .gitignore Makefile README.md reports
git diff --cached --name-status
git diff --cached --check
git diff --cached -- .github/workflows/quality.yml Makefile README.md .gitignore
git commit -m "ci(docs): connect all change gates and archive local acceptance evidence" -m "Integrates 14 validated 2026-12-04 OpenSpec changes into quality CI, README, and sanitized reports; see reports/change-map.md and reports/verification.md. Remote CI and human review remain pending."
```

验证：从 Git Bash 根目录运行 `make check`（已含 verify）、`make check-security`、`make smoke`、`make e2e`、`make load-smoke`；隔离 DSN 下 `make check-db`。当前 Windows 主机可在 PowerShell 用 `& 'D:\git\Git\bin\bash.exe' -lc 'make check'`；组员也可直接在 Git Bash 运行 `make check`，不依赖本机绝对路径。CI 和 README 以最终集成状态审查。审核证据：[核查表](checklist.md)、[质量门禁](quality-gate.md)、[功能验收](verification.md)和三份风险记录。

## 暂存前敏感信息核对（每次提交前执行）

项目成员执行下列只显示路径的命令，检查输出。`.env.example` 是允许的模板；真实 `.env`、`.env.acceptance`、`.env.backup-*`、`tmp/`、`data/`、覆盖率文件、构建产物、数据库/卷文件都不应出现在暂存清单。切勿用 `git add -A`、`git add .` 或 `git add -f` 代替上述白名单。

```powershell
git diff --cached --name-only
git ls-files -- .env .env.acceptance '.env.backup-*' 'tmp/*' 'data/*' 'web/dist/*' 'web/test-results/*'
git check-ignore -v -- .env .env.acceptance .env.backup-2026-12-05
git diff --cached --check
```

最后两项只核对文件名/忽略规则，不能单独证明内容无密钥。已实际运行 `bash scripts/check-secrets.sh`（通过六项扫描回归）、`python scripts/test_evidence_redaction.py`（3/3）；`docs/yang-evaluation/frontend-io-results.jsonl` 的 24 条记录中三个登录响应的 token 均为 `[REDACTED]`。`docs/yang-evaluation/llm-output-results.jsonl` 本轮待提交记录为离线评估，6 条中 3 条 `offline-demo`、3 条无模型字段；不要把它描述成六条真实模型结果。`docs/yang-evaluation/llm-case-results.jsonl` 不在本轮状态清单。审核者仍须人工看 `git diff --cached` 中的 JSONL/Markdown、报告与脚本，确认没有 API Key、密码、会话令牌、真实个人数据或原始敏感模型日志。发现问题应先撤销该文件暂存并安全脱敏，保留原测试状态和失败结论。

## PR、保护规则和非作者审核

`.github/workflows/quality.yml` 的实际 workflow 名称是 `quality`，PR 触发；job ID 是 **`verify`、`security`、`containers`、`e2e`**。这四个 job 应全设为 required status checks。GitHub UI 可能显示为 `verify` 或 `quality / verify` 等形式：**以首个真实 PR 的检查列表中由 GitHub Actions 发布的准确上下文为准**，不要把 step 名称（例如 `Run security gate`）设成 required。`verify` 包含 `make check`、race、Redis、MySQL；`security` 包含密钥与依赖；`containers` 构建镜像；`e2e` 启动、Playwright、负载及 k6。任何 job 失败都不得合入。

仓库管理员在 GitHub **Settings → Branches → Add classic branch protection rule**（或等价 Ruleset）选择 `main`：Require a pull request before merging；至少 1 名**非作者** approval；Dismiss stale approvals / 要求最近 push 重新审核；Require status checks，勾选上述四个真实上下文并指定 GitHub Actions 来源；Require conversation resolution；禁止 force push / delete 和绕过（若权限支持）。先让 PR 运行一次再选择实际出现的检查名，并截图/记录设置与 merge box。GitHub 官方说明：[保护规则](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/managing-a-branch-protection-rule)、[required checks](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets)。

成员确认所有本地组提交和敏感核查后执行：

```powershell
git status --short
git log --oneline -8
git push -u origin change/2026-12-04-secret-scan-evidence
gh pr create --draft --base main --head change/2026-12-04-secret-scan-evidence --title "Integrate 14 validated engineering closeout changes" --body-file reports/pr-description-draft.md
```

`reports/pr-description-draft.md` 若未创建，可直接将下节文字粘到 GitHub 创建 PR 的正文，或由成员保存到忽略的 `tmp/pr-body.md` 后把 `--body-file` 改成该路径。不得把不存在的 PR URL/SHA/审核人写入正文。完成初轮检查后 `gh pr ready`，邀请非作者组员 Review。审核清单：14 项 Requirement/Scenario→代码→断言逐一核对；身份/跨班/答案隐藏；模型引用和失败路径；独立 MySQL 回滚/迁移/EXPLAIN；Redis 恢复；覆盖率/性能/安全阈值；四个 CI job 真正执行；敏感文件白名单；README/规约/命令一致；历史失败仍可查。审核者应留下具体文件与场景意见，不能只点 Approve。

CI 失败时成员在 PR Checks 或 Actions 查看失败的 **job/step、提交 SHA、实际日志**，先区分环境网络超时与代码断言；在本地复现对应 `make`/测试，修复后新提交并 push，等待新 SHA 的四个 job 重新通过。网络错误可按项目规定临时代理重试本地命令，但不能关闭 TLS、漏洞审计、断言或 CI。GitHub [日志查看](https://docs.github.com/en/actions/how-tos/monitor-workflows/use-workflow-run-logs)与[失败 job 重跑](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs)只针对临时基础设施故障；代码失败应提交修复并在新 SHA 重跑。任何日志发布前检查是否含凭据。

四个 required job 对最终 SHA 全绿、非作者批准、讨论解决、主干保护实际阻止未达门禁的合入后，提交人按仓库合并策略在 GitHub 合入 `main`，不要直接推 main。保留 PR URL、最终 SHA、审核记录与 CI run 链接，补入真实人工证据；合入后的 `main` 再验证一次。

## 真实远程门禁先红后绿（可选的安全重演）

本地已有真实密钥扫描、复习路径 E2E、持久化和 Qdrant 失败；**它们不是远程 CI 拒绝合入的证据**。若老师要求远程先红后绿，可在现有分支的 **Draft PR** 先由成员人工提交仅 `2026-12-04-empty-vector-collection-search` 四份 OpenSpec 文件及 `api/internal/vectorstore/qdrant_test.go` 中新增的缺集合回归测试，**暂不提交 `qdrant.go` 修复**。该测试在修复前本地确实失败过；先人工 `git diff -- api/internal/vectorstore/qdrant_test.go` 确认没有别的 hunk，再暂存。推送 Draft PR，等待真实 `verify` job 执行：只有日志明确显示该测试失败，才记为远程 RED；记录 run URL、SHA、错误断言和保护规则阻止合入的界面。随后按组 4 提交实际 `qdrant.go` 修复和剩余变更；最终同一 PR 的新 SHA 四个 job 全绿，才记为 GREEN。首个测试提交是 **2026-12-05 重新执行的回归验证**，不是旧远程 CI 历史。若原工作流未运行该测试、失败原因与断言无关或保护规则尚未生效，不能宣称完成先红后绿；可放弃这项重演并如实记录。不要重新放入真实密钥、污染 main 或伪造截图。

若选择此重演，**将上面的 PR 创建步骤提前到测试专用提交后执行一次**，保持同一个 Draft PR；完成七组后只 push 新提交，不再 `gh pr create`。组 4 的 `git add` 命令会忽略已经提交且未再变化的回归测试和规约文件，成员仍须核对暂存清单。若不做重演，则按通常顺序完成七组后才创建 PR。

## 合入后的 OpenSpec 归档

`CONTRIBUTING.md` 要求合并验收后由提交人归档。当前 CLI `npx --yes @fission-ai/openspec@1.15.0 archive --help` 已只读核对：`archive <change-name>` 会归档 change 并更新主规约；不要用 `--no-validate` 或无理由 `--skip-specs`。成员在合并后的干净工作树依依赖顺序逐个归档，例如先 `seed-material-integrity` 再 `content-citation-prompt`，先 `env-initialization` 再其余配置门禁。每次核对主规约变更；14 项归档后同步调整 `Makefile CHANGE_IDS`（它目前逐项验证未归档目录，否则 `make check` 会失败），运行主规约及剩余 change 的严格校验、`make check`、`make check-security`，通过另一份经审核的归档 PR 提交。归档、合并、标签及其远程结果目前均为 **NOT RUN**。
