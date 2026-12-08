# 项目报告 · CampusClaw

- 项目：CampusClaw — 面向高校教师与学生的课程资料检索、内容生产、作业批改、评价反馈与课后辅导一体化教学平台
- 成员与分工（3 人）：
  - 刘恺骐（2601110889）：负责智能命题、智能备课、智能预习单、虚拟学生课堂演练（`api/internal/content/`、`api/internal/agent/content_production.go`、`web/src/pages/teacher/Home.tsx`）；参与工程骨架与 OpenSpec/规则基线搭建、公共主路径集成、CI 安全扫描兼容修复，并完成对杨瑾文评价与队列模块的交叉验收（[review-08](reports/review-08.md)）。
  - 刘沛鑫（2601110924）：负责个性化复习路径、追问式辅导、课堂回答聚类、自适应练习闯关（`api/internal/tutoring/`、`mcp-teaching-tools/`、`web/src/pages/student/Tutoring.tsx`、`web/src/pages/teacher/ClassroomCluster.tsx`）；主责核心主路径、持久化异步队列、数据库/安全/CI 门禁脚本、真实模型复验、压测与交付报告归档。
  - 杨瑾文（2601110984）：负责多模态主观题批改、班级讲评、学习诊断、作答过程回放与原创性审查及评价工作台（`api/internal/teaching/modules/evaluation/`、`api/internal/teaching/handlers.go`、`web/src/pages/teacher/Evaluation.tsx`）；完成工作区导航登出修复、评价首屏概览可视化、作答回放深链与空快照修复，并对刘沛鑫辅导模块进行交叉验收（[review-07](reports/review-07.md)）。
- 仓库：https://github.com/sheepy-yang/CampusClaw_Group
- 演示视频下载地址：[待录屏上传百度/北大网盘后填写]（录制脚本见 [demo-guide.md](reports/demo-guide.md)）
- 支撑记录目录：[reports/](reports/README.md)
- 日期：2026-12-08

---

## 1. 一句话介绍

为高校课程的任课教师和选课学生，解决教学资料复用难、命题备课与主观题批改重复劳动重、课后辅导缺少学情依据的问题。

---

## 2. AI 写了什么

业务代码与规约（`api/`、`mcp-teaching-tools/`、`web/`、`openspec/` 共 23 个有效变更）主要由 AI 协作生成；除此之外，AI 还产出了四类工程与质量资产：

- **规则与核查清单**：`AGENTS.md`、`.cursor/rules/` 下 8 份规则文件（含 `review-definition-of-done.mdc`、`backend-development.mdc`、`security-development.mdc`、`testing.mdc`、`ai-application.mdc`、`data-governance.mdc`、`product-design.mdc`、`deployment-operations.mdc`）。
- **自动化测试与 E2E**：后端单元/竞态/独立 MySQL 与 Redis 集成测试（`api/internal/**/_test.go`、`mcp-teaching-tools/internal/**/_test.go`）及 4 份 Playwright 端到端回归（`web/e2e/core.spec.ts`、`tutoring.spec.ts`、`workspace-nav.spec.ts`、`replay.spec.ts`）。
- **审核、三查与压测记录**：8 份审核记录（`reports/review-01.md`～`review-08.md`）、3 份高风险排查（`reports/risk-concurrency.md`、`risk-transaction.md`、`risk-authz.md`）、压测脚本与报告（`scripts/load-smoke.py`、`tests/load/core-paths.js`、`reports/bench.md`）。
- **契约、门禁与文档**：OpenAPI 契约（`docs/openapi.yaml`）、CI 工作流（`.github/workflows/quality.yml`）、门禁与校验脚本（`Makefile`、`scripts/check-secrets.sh`、`scripts/test-fill-env-defaults.sh`、`scripts/check_coverage.py`、`scripts/redact_evidence.py`）及 `README.md`、`reports/verification.md`、`reports/quality-gate.md`。

**使用的 Harness**：刘恺骐使用 Cursor（注入 `.cursor/rules/*.mdc` 与 `AGENTS.md`）；刘沛鑫使用 Codex（约束写入 `AGENTS.md`）；杨瑾文使用工具待本人确认补充。

**七类核查清单位置**：[AGENTS.md](AGENTS.md) 与 [.cursor/rules/review-definition-of-done.mdc](.cursor/rules/review-definition-of-done.mdc)（`alwaysApply: true`），执行台账见 [checklist.md](reports/checklist.md)：

| 类别 | 核查问题 | 检查手段 |
|---|---|---|
| 接口入口 | 参数校验、认证状态码、跨班隐藏与错误体是否一致？ | 脚本（`api` HTTP 测试、`make openapi`、`make e2e`） |
| 业务逻辑 | 状态流转、确认/发布冻结、引用绑定与模型输出校验是否合规？ | AI 自审（对照 `openspec/changes/*/specs/`）+ 脚本（`make openspec`、`make check`、固定评测） |
| 数据库 | 迁移幂等、必要索引、查询计划与事务回滚是否安全？ | 脚本（独立 `_test` MySQL 集成测试与故障注入 `make check-db`） |
| 公共函数 | 空值、边界值、格式与关键模块分支是否覆盖？ | 脚本（单元测试、`make check-format`、`make check-coverage`） |
| 错误处理 | 模型异常、未确认队列消息、畸形配置与依赖故障是否不留脏状态？ | 脚本（故障注入、重试边界、`make check-env`、Redis 恢复测试） |
| 安全 | 密钥明文、依赖漏洞、注入/越权与 MCP 鉴权是否受控？ | 脚本（`make check-security`）+ 人工确认权限语义 |
| 性能 | 并发读路径、检索延迟、错误率与吞吐量是否达标？ | 脚本（`make load-smoke` + 30 秒 k6 `tests/load/core-paths.js`，见 `reports/bench.md`） |

---

## 3. 审核记录

`reports/` 共归档 8 份可复核记录（`review-01`～`review-06`、`review-08` 由 AI 自审或自动化脚本发现并修复，`review-07`、`review-08` 含组员交叉验收）：

| 记录 | 审查对象与来源 | 手段 | 查了什么 | 怎么判的 | 结果 |
|---|---|---|---|---|---|
| [review-01](reports/review-01.md) | 密钥扫描与证据脱敏（AI+脚本） | 代码审查 + `check-secrets.sh` | 扫描误报、历史证据令牌、`deploy.sh smoke` 打印登录体 | 0 误报、不留可恢复令牌 | 已修复并清历史令牌，回归与 `make smoke` 通过 |
| [review-02](reports/review-02.md) | 普通测试与模型隔离（脚本+AI） | `go test` 失败诊断 + 回归 | 单测默认读 `.env` 调外部网关 | 普通单测确定性离线，真模型须显式开关 | 修复隔离后 `go test ./...` 退出 0，真模型 6 例全过 |
| [review-03](reports/review-03.md) | 复习路径端到端（E2E+AI） | Playwright + Go 回归 | 离线适配缺 `knowledgePoint`/`detail` 报错 | 证据绑定输出 3–5 有效步，未知点仍拒 | 修复后 E2E 由 4/5 升至 5/5 全过 |
| [review-04](reports/review-04.md) | 空向量库检索（k6+AI） | 30 秒 k6 + Qdrant 回归 | 新建库 Qdrant 集合 404 被判 503 | 集合不存在返空向量并保留关键词检索 | 修复后 k6 760 请求 0 失败，P95 930.94 ms |
| [review-05](reports/review-05.md) | 真模型复习路径重试（E2E+AI） | 真实栈 E2E + 重试单测 | 真实模型偶发输出不合法报错 | 非法草稿最多重试 1 次、校验前不落库 | 补单测并使真实栈 E2E 5/5 通过 |
| [review-06](reports/review-06.md) | 真模型引用与 `.env` 持久化（脚本+AI） | 真实网关 + 重启复验 + shell 回归 | 提示词缺完整引用对象；`fill-env-defaults.sh` `sed` 未转义 `&` 致 DSN 畸形回退内存 | 引用精确匹配不可变分块；畸形 DSN 拒启且重启不丢数据 | 双问题修复后 4 项内容重启复验全过 |
| [review-07](reports/review-07.md) | 杨瑾文交叉验收刘沛鑫辅导模块 | 代码审查 + Go 测试 + 浏览器实测 | 复习路径、追问、聚类、自适应闯关及 MCP | 角色/班级隔离、防泄答案、匿名不计成绩 | 单测与浏览器 7 步走查全过，截图归档 |
| [review-08](reports/review-08.md) | 刘恺骐交叉验收杨瑾文评价与队列 | 代码审查 + `-race` + 链接校验 | 评价 4 能力权限/脱敏/竞态、变更纳管与链接 | `-race` 零竞态、OpenSpec 全纳管、0 坏链 | `-race` 全过；修未合入坏链及 `Makefile` 漏接 3 变更 |

注：历史 [PR #1](https://github.com/sheepy-yang/CampusClaw_Group/pull/1) 合并时无非作者 `APPROVED`（详见 [quality-gate.md](reports/quality-gate.md)），后续收尾 PR 将由非作者组员完成复核与 Approve。

---

## 4. 高风险三查

三项专项排查均已落盘且命令可复跑：

| 风险项 | 排查记录 | 手段、范围与判据 | 结果与复跑命令 |
|---|---|---|---|
| 并发 | [risk-concurrency.md](reports/risk-concurrency.md) | Go `-race` 重复 10 轮覆盖内容并发发布（内存仓库）+ `StoreRepository` 16 并发幂等创建；判据：零竞态、幂等一致 | **PASS**：`cd api && go test -race ./internal/content -run 'Test(ConcurrentPublishIsIdempotent|StoreRepositorySkillNamesAndConcurrentCreateOrGet)' -count=10 -v` |
| 事务 | [risk-transaction.md](reports/risk-transaction.md) | 真实 MySQL 8.0 独立 `_test` 库上以 `BEFORE INSERT` 触发器向 `SQLPersistence.save` 注入故障；判据：失败完整回滚、撤除后原子提交 | **PASS**（日志见 [database-check-2026-12-04.md](reports/automated/database-check-2026-12-04.md)）：`TEST_MYSQL_DSN=... TEST_MYSQL_SCHEMA_DSN=... make check-db` |
| 权限 | [risk-authz.md](reports/risk-authz.md) | 内容/评价/辅导/MCP 定向 HTTP 负向测试 + Playwright 跨班 E2E；判据：未登录 401、越权 403、跨班 404 不枚举、学生视图脱敏且防泄答案 | **PASS**（完整定向命令见 [risk-authz.md](reports/risk-authz.md)）：`cd api && go test -race ./internal/content ./internal/teaching ./internal/httpserver ./internal/tutoring -count=1` 与 `cd mcp-teaching-tools && go test ./internal/mcp -count=1` |

---

## 5. 门禁与演示

- **统一门禁配置与结果**（台账见 [quality-gate.md](reports/quality-gate.md)）：
  - `make check`：覆盖全部 23 个 OpenSpec `--strict`、`docs/openapi.yaml`、`api`/`mcp-teaching-tools` `go test` 与 `go vet`、`web` 构建与 `npm audit`、`docker compose config`、`make check-env`、`gofmt` 与覆盖率下限；2026-12-08 全量复跑 **PASS**（原始日志见 [make-check-2026-12-08.txt](reports/automated/make-check-2026-12-08.txt)）。
  - `make check-security` 与压测门禁：密钥扫描、安全反例、`govulncheck@v1.9.0`（Go 1.27.4，0 漏洞，见 [dependency-risk-final-2026-12-05.md](reports/automated/dependency-risk-final-2026-12-05.md)）、`npm audit` 0 高危；`make load-smoke`（100 请求 0 失败，P95 14.71 ms）与 30 秒 k6（760 请求 0 失败，P95 930.94 ms，24.71 req/s）均达标（见 [bench.md](reports/bench.md)）。
- **门禁「先红后绿」真实证据**：
  - [PR #1](https://github.com/sheepy-yang/CampusClaw_Group/pull/1) 中，提交 `19690f1` 触发 CI [run 47509964531](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531) 失败：`security` 作业检出 Go 1.27.3 标准库漏洞 **GO-2026-6859**；提交 `33f6df5` 升级 CI 与三个 Dockerfile 至 Go 1.27.4 后，[run 47514276033](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033)（合并前）与 [run 47521205546](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47521205546)（合并后）四项作业全绿。
  - 前端缺陷红→绿对照：作答回放空快照崩溃红灯 [replay-crash-red-2026-12-07.txt](reports/automated/replay-crash-red-2026-12-07.txt) → 修复后 Playwright 13/13 全绿 [e2e-full-after-replay-layout-2026-12-07.txt](reports/automated/e2e-full-after-replay-layout-2026-12-07.txt)。
- **主干分支保护与录屏现状（如实说明）**：2026-12-06 查询时 `main` 尚未开启分支保护且 PR #1 无非作者 Approve；管理员（`sheepy-yang`）将在收尾 PR 开启保护并完成非作者 Approve 后合入。≤3 分钟演示录屏按 [demo-guide.md](reports/demo-guide.md) 录制（先跑验证命令再演示师生核心流程），上传网盘后回填开头链接。

---

## 6. 复盘

- **最具体的一次返工**：`scripts/fill-env-defaults.sh` 用 `sed` 写入演示 `MYSQL_DSN` 时未转义替换串里的 `&`，生成 `parseTime=trueMYSQL_DSN=...` 畸形 DSN；API 与 Worker 解析失败后静默回退至内存存储，重启容器复验时已确认的真实模型备课/命题记录全部丢失才暴露（见 [review-06.md](reports/review-06.md) 与 [final-recheck-2026-12-05.md](reports/automated/final-recheck-2026-12-05.md)）。
- **原因与代价**：初始化脚本缺少转义与回归用例，配置加载层对非法 `MYSQL_DSN` 未 fail-closed；导致回溯排查、修复 `.env`、重建 API/Worker 镜像并重跑完整实测与重启复验（具体人工耗时待小组成员核实补填）。
- **已落地的可执行改法**：① 修复 `scripts/fill-env-defaults.sh` 安全转义并自动修补该畸形模式；② 在 `api/internal/config/config.go` 对畸形 `MYSQL_DSN` 显式报错拒启（不回显凭证）；③ 新增 `scripts/test-fill-env-defaults.sh` 绑定为 `make check-env` 并写死进 `make check` 门禁。
