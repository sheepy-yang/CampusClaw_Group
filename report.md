# 项目报告 · CampusClaw

- 项目：CampusClaw — 面向高校教师与学生的课程资料检索、内容生产、作业批改、评价反馈与课后辅导一体化教学平台
- 成员与分工（3 人）：
  - 刘恺骐（2601110889）：负责智能命题、智能备课、智能预习单、虚拟学生课堂演练（`api/internal/content/`、`api/internal/agent/content_production.go`、`web/src/pages/teacher/Home.tsx`）；参与项目工程骨架与 OpenSpec/规则基线搭建、公共资料检索/流式助手/作业流程集成、OpenAPI 与主路径 E2E、CI 安全扫描兼容修复，并完成对杨瑾文评价与队列模块的交叉验收（[review-08](reports/review-08.md)）。
  - 刘沛鑫（2601110924）：负责个性化复习路径、追问式辅导、课堂回答聚类、自适应练习闯关（`api/internal/tutoring/`、`mcp-teaching-tools/`、`web/src/pages/student/Tutoring.tsx`、`web/src/pages/teacher/ClassroomCluster.tsx`）；主责核心主路径、持久化异步队列、数据库/安全/CI 门禁脚本、真实模型复验、压测与交付报告归档。
  - 杨瑾文（2601110984）：负责多模态主观题批改、班级讲评、学习诊断、作答过程回放与原创性审查及评价前端工作台（`api/internal/teaching/modules/evaluation/`、`api/internal/teaching/handlers.go`、`web/src/pages/teacher/Evaluation.tsx`）；完成工作区导航登出修复、评价首屏概览可视化、作答回放深链与空快照修复，并对刘沛鑫辅导模块进行交叉验收（[review-07](reports/review-07.md)）。
- 仓库：https://github.com/sheepy-yang/CampusClaw_Group
- 演示视频下载地址：[待录屏上传百度/北大网盘后填写]（录制脚本与命令清单见 [demo-guide.md](reports/demo-guide.md)）
- 支撑记录目录：[reports/](reports/README.md)
- 日期：2026-12-08

---

## 1. 一句话介绍

为高校课程的任课教师和选课学生，解决教学资料复用难、命题备课与主观题批改重复劳动重、课后辅导缺少学情依据的问题。

---

## 2. AI 写了什么

业务代码与规约（`api/`、`mcp-teaching-tools/`、`web/`、`openspec/` 共 23 个有效变更）主要由 AI 协作生成；除此之外，AI 还产出了以下四类工程与质量资产：

- **规则与核查清单**：`AGENTS.md`、`.cursor/rules/` 下 8 份规则文件（`review-definition-of-done.mdc`、`backend-development.mdc`、`security-development.mdc`、`testing.mdc`、`ai-application.mdc`、`data-governance.mdc`、`product-design.mdc`、`deployment-operations.mdc`，含七类核查清单与检查手段）。
- **自动化测试与端到端脚本**：后端单元测试、竞态测试与独立 MySQL/Redis 集成测试（`api/internal/**/_test.go`、`mcp-teaching-tools/internal/**/_test.go`）、Playwright 浏览器端到端回归（`web/e2e/core.spec.ts`、`tutoring.spec.ts`、`workspace-nav.spec.ts`、`replay.spec.ts`）。
- **审核、风险排查与压测记录**：8 份审核记录（`reports/review-01.md`～`review-08.md`）、3 份高风险专项排查（`reports/risk-concurrency.md`、`risk-transaction.md`、`risk-authz.md`）、压测脚本与汇总（`scripts/load-smoke.py`、`tests/load/core-paths.js`、`reports/bench.md`）。
- **契约、门禁编排与文档**：OpenAPI 3.0 契约（`docs/openapi.yaml`）、GitHub Actions 质量工作流（`.github/workflows/quality.yml`）、统一门禁与校验脚本（`Makefile`、`scripts/check-secrets.sh`、`scripts/test-fill-env-defaults.sh`、`scripts/check_coverage.py`、`scripts/redact_evidence.py`）以及 `README.md`、`reports/verification.md`、`reports/quality-gate.md`、`reports/demo-guide.md`。

**使用的 Harness**：刘恺骐使用 Cursor（含 `.cursor/rules/*.mdc` 与 `AGENTS.md` 规则注入）；刘沛鑫使用 Codex（配置与约束写入 `AGENTS.md`）；杨瑾文使用工具待本人确认补充（已参与提交与交叉验收）。

**七类核查清单位置**：完整清单写入 [AGENTS.md](AGENTS.md)「AI 生成代码七类核查清单」与 [.cursor/rules/review-definition-of-done.mdc](.cursor/rules/review-definition-of-done.mdc)（`alwaysApply: true`），执行证据归档于 [checklist.md](reports/checklist.md)、`reports/risk-*.md` 与 [bench.md](reports/bench.md)：

| 类别 | 核查问题 | 检查手段 |
|---|---|---|
| 接口入口 | 参数校验、认证状态码、跨班资源隐藏与错误体是否一致？ | 脚本（`cd api && go test ./internal/content ./internal/teaching ./internal/httpserver -count=1`、`make openapi`、`make e2e`） |
| 业务逻辑 | 状态流转、教师确认/发布冻结、引用绑定与模型输出校验是否符合 OpenSpec 场景？ | AI 自审（对照 `openspec/changes/*/specs/`）+ 脚本（`make openspec`、`make check` 与固定 AI 评测） |
| 数据库 | 迁移幂等、必要索引、查询计划与事务回滚是否安全？ | 脚本（独立 `_test` MySQL 集成测试与 `BEFORE INSERT` 触发器故障注入 `make check-db`） |
| 公共函数 | 空值、边界值、格式与关键模块分支是否覆盖？ | 脚本（单元测试、`make check-format` 与覆盖率下限门禁 `make check-coverage`） |
| 错误处理 | 模型输出异常、队列未确认消息、配置畸形与依赖故障是否不留脏状态？ | 脚本（故障注入、重试边界、环境初始化回归 `make check-env` 及 Redis 恢复测试） |
| 安全 | 密钥明文、依赖漏洞、注入/越权与 MCP 鉴权是否受控？ | 脚本（`make check-security`：密钥扫描、安全反例、`govulncheck`、`npm audit`）+ 人工确认权限语义 |
| 性能 | 并发读路径、检索延迟、错误率与吞吐量是否满足阈值？ | 脚本（有界并发冒烟 `make load-smoke` + 30 秒 k6 压测 `tests/load/core-paths.js`，结果见 `reports/bench.md`） |

---

## 3. 审核记录

仓库 `reports/` 下共保留 8 份可核查记录（`review-01`～`review-06` 与 `review-08` 含 AI 自审或自动化脚本发现并修复，`review-07`、`review-08` 为组员交叉验收）：

| 记录 | 审查对象与来源 | 手段 | 查了什么 | 怎么判的 | 结果 |
|---|---|---|---|---|---|
| [review-01](reports/review-01.md) | 密钥扫描与证据脱敏（AI 自审+脚本） | 代码审查 + `check-secrets.sh` + 脱敏回归 | 扫描器误报、历史证据中可恢复会话令牌、`deploy.sh smoke` 打印登录体 | 0 误报、扫描失败闭环、证据/日志不留可恢复令牌 | 已修误报与脱敏并清理历史记录，回归测试与 `make smoke` 全过 |
| [review-02](reports/review-02.md) | 普通测试与真实模型隔离（脚本失败+AI 诊断） | `go test ./...` 失败诊断 + 回归测试 | `TestYangLLMOutputSummary` 与虚拟课堂测试默认读 `.env` 调外部网关 | 普通单测确定性离线，真实模型评测须显式 `CAMPUSCLAW_REAL_LLM_TEST=1` | 修复隔离后 `go test ./...` 退出 0，显式真模型 6 例全过 |
| [review-03](reports/review-03.md) | 学生复习路径端到端（E2E 失败+AI 自审） | Playwright E2E + Go 回归 | `POST /api/v1/skills/review-path` 离线适配缺 `knowledgePoint`/`detail` 报错 | 证据绑定输出 3–5 个有效步骤，未知知识点仍拒 | 修复离线适配器后 E2E 由 4/5 升至 5/5 全过 |
| [review-04](reports/review-04.md) | 空向量库检索（k6 压测失败+AI 自审） | 30 秒 k6 压测 + Qdrant 回归 | 首次 upsert 前 Qdrant 集合不存在返回 404 被判 503 `RETRIEVAL_UNAVAILABLE` | 集合不存在返空向量命中并保留关键词检索，集合异常仍报错 | 修复后 k6 760 请求 0 失败（此前 217/217 检索失败），P95 930.94 ms |
| [review-05](reports/review-05.md) | 真实模型复习路径偶发失败（E2E+AI 自审） | 真实栈 Playwright + 重试单测 | 真实模型单次输出偶发不合法导致 `MODEL_OUTPUT_INVALID` | 非法草稿最多重试 1 次、校验前不落库、依赖错不重试 | 新增 `TestReviewPathRetriesInvalidOutputOnlyOnce` 并使真实栈 E2E 5/5 通过 |
| [review-06](reports/review-06.md) | 真实模型内容引用与 `.env` 持久化（脚本+AI 自审） | 真实网关复验 + 重启检查 + shell 回归 | ① 提示词缺完整引用对象导致 `CITATION_CONTENT_MISMATCH`；② `fill-env-defaults.sh` `sed` 未转义 `&` 致 MySQL DSN 畸形回退内存 | 引用须精确匹配不可变分块；畸形 DSN 须拒启且确认数据重启不丢失 | 双问题修复后 4 项内容重启复验全过，归档见 [final-recheck-2026-12-05.md](reports/automated/final-recheck-2026-12-05.md) |
| [review-07](reports/review-07.md) | 杨瑾文交叉验收刘沛鑫辅导模块 | 代码审查 + Go 测试 + 浏览器实测 | 复习路径、追问辅导、回答聚类、自适应闯关及 MCP 工具 | 角色/班级隔离、防泄答案、匿名聚类、不计正式成绩 | 单元测试与浏览器 7 步走查全过，截图归档于 `reports/human-evidence/liu-cross-accept-2026-12-07/` |
| [review-08](reports/review-08.md) | 刘恺骐交叉验收杨瑾文评价与队列模块 | AI 代码审查 + `go test -race` + 链接校验 | 评价 4 能力权限/脱敏/竞态、12-07 变更纳管与报告链接一致性 | `-race` 零竞态、OpenSpec 全纳管、报告 0 坏链 | 评价/队列 `-race` 测试全过；查出并修复 `verification.md`/`README.md` 未合入坏链、`Makefile` 漏接 3 个变更与 `pr-description-draft.md` 坏链 |

注：历史 [PR #1](https://github.com/sheepy-yang/CampusClaw_Group/pull/1) 合并时无非作者 `APPROVED` 记录（`reports/quality-gate.md` 已如实登记），本次收尾将通过新建 PR 补齐非作者审阅与 Approve。

---

## 4. 高风险三查

三项专项排查均已落盘且附可复跑命令：

| 风险项 | 排查记录 | 手段与范围 | 判据与结果 | 复跑命令 |
|---|---|---|---|---|
| 并发 | [risk-concurrency.md](reports/risk-concurrency.md) | Go `-race` 竞态检测重复 10 轮，覆盖内容并发发布 `TestConcurrentPublishIsIdempotent`（以及评价与队列包 `-race` 复测） | 无数据竞争、并发发布幂等、版本号与冻结摘要一致；结果：**PASS**（10/10 无竞态） | `cd api && go test -race ./internal/content -run '^TestConcurrentPublishIsIdempotent$' -count=10 -v` |
| 事务 | [risk-transaction.md](reports/risk-transaction.md) | 真实 MySQL 8.0 独立 `_test` 库上通过 `BEFORE INSERT` 触发器在 `SQLPersistence.save` 索引写入阶段注入故障 | 失败后旧载荷与旧索引完整保留、新索引不存在；撤除触发器后新载荷与索引原子提交；结果：**PASS**（归档见 [database-check-2026-12-04.md](reports/automated/database-check-2026-12-04.md)） | `TEST_MYSQL_DSN=... TEST_MYSQL_SCHEMA_DSN=... make check-db` |
| 权限 | [risk-authz.md](reports/risk-authz.md) | 定向 HTTP/服务/MCP 负向安全测试 + Playwright 跨班 E2E，覆盖内容生产、评价、辅导与 MCP 工具 | 未登录 401、越权 403、跨班/他人资源 404 不枚举、学生视图脱敏且防模型泄答案、MCP 校验 Bearer 令牌与角色过滤；结果：**PASS** | `cd api && go test ./internal/content ./internal/teaching ./internal/httpserver ./internal/tutoring -run 'Test(HTTPValidationAuthorizationAndConflictErrors|HTTPWorkflowFailureAndCrossClassErrors|SharedContentLifecycleDeniesCrossClassAndNonPublishableRecords|StudentContentViewEnforcesDiagnosisOwnerAndRemovesReviewInputs|EvaluationHTTPClassReviewThresholdAnonymizeAndStudentForbidden|EvaluationHTTPDiagnosisEvidenceReleaseAndCrossClass|TutoringRoutesRequireAuthentication|ReviewPathHTTPRoleValidationAndStrictJSON|MCPHTTPFiltersToolsAndChecksRoleBeforeCall|SocraticTutorRejectsUnsafeInputAndModelAnswerLeak)' -count=1 -v` 与 `cd mcp-teaching-tools && go test ./internal/mcp -run 'Test(MCPRequiresBearerToken|MCPRejectsMalformedEnvelopeAndTrailingJSON|ToolCallTimeoutIsMappedWithoutLeakingDetails)' -count=1 -v` |

---

## 5. 门禁与演示

- **统一门禁配置与结果**（完整台账见 [quality-gate.md](reports/quality-gate.md)）：
  - `make check`：串联 `.env` 初始化、全部 23 个 OpenSpec `--strict` 校验、`docs/openapi.yaml` 校验、`api` 与 `mcp-teaching-tools` `go test`/`go vet`、`web` `npm ci`/`build`/`audit`、`docker compose config`、`scripts/test-fill-env-defaults.sh`、`gofmt` 与覆盖率下限（`content` 66.3%、`tutoring` 68.8%、`evaluation` 74.1%、`mcp` 79.5%）；2026-12-08 本地全量复跑 **PASS**。
  - `make check-security`：`scripts/check-secrets.sh`、`api` 认证/安全测试、`govulncheck@v1.9.0`（要求 Go 1.27.4，CI 与 Dockerfile 已统一锁定）与 `npm audit --audit-level=high`；Go 1.27.4 环境下零漏洞 **PASS**（归档见 [dependency-risk-final-2026-12-05.md](reports/automated/dependency-risk-final-2026-12-05.md)）。
  - `make check-db` 与压测门禁：独立 `_test` MySQL 迁移/回滚测试 **PASS**；`make load-smoke`（100 请求 0 失败、P95 14.71 ms）与 30 秒 k6（760 请求 0 失败、P95 930.94 ms、24.71 req/s）均达标（见 [bench.md](reports/bench.md)）。
- **门禁「先红后绿」真实证据**：
  - [PR #1](https://github.com/sheepy-yang/CampusClaw_Group/pull/1) 中，提交 `19690f1` 触发 CI [run 47509964531](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531) 失败：`security` 作业的 `govulncheck` 检出 Go 1.27.3 标准库漏洞 **GO-2026-6859**；提交 `33f6df5` 将 CI 与三个 Dockerfile 升级至 Go 1.27.4 后，[run 47514276033](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033)（合并前）与 [run 47521205546](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47521205546)（合并后）四项作业（`verify`、`security`、`containers`、`e2e`）全部转绿。
  - 浏览器缺陷另附红→绿对照：作答回放空快照崩溃红灯 [replay-crash-red-2026-12-07.txt](reports/automated/replay-crash-red-2026-12-07.txt) → 修复后 Playwright 13/13 全绿 [e2e-full-after-replay-layout-2026-12-07.txt](reports/automated/e2e-full-after-replay-layout-2026-12-07.txt)。
- **主干分支保护与合入现状（如实说明）**：2026-12-06 查询时 `main` 尚未开启分支保护且 PR #1 无非作者 Approve（详见 [quality-gate.md](reports/quality-gate.md)）；仓库管理员（`sheepy-yang`）将在本次收尾 PR 启用分支保护并由非作者完成最终 Approve 后合入。
- **≤3 分钟演示录屏安排**：按 [demo-guide.md](reports/demo-guide.md) 录制，先在终端运行 `make check` 展示门禁全绿，再在浏览器演示教师端与学生端核心教学流程；上传百度/北大网盘后将链接回填至本文开头。

---

## 6. 复盘

- **最具体的一次返工**：`scripts/fill-env-defaults.sh` 用 `sed` 写入演示默认 `MYSQL_DSN` 时未转义替换字符串里的 `&`，导致生成的 `.env` 出现 `parseTime=trueMYSQL_DSN=...` 畸形 DSN；API 与 Worker 解析失败后静默回退至内存存储，直到重启容器复验时发现所有已确认的真实模型备课/命题记录全部丢失才暴露（详述见 [review-06.md](reports/review-06.md) 与 [final-recheck-2026-12-05.md](reports/automated/final-recheck-2026-12-05.md)）。
- **原因与代价**：一是初始化脚本缺少特殊字符转义与回归用例；二是配置加载层在声明了外部数据库却格式非法时没有 fail-closed，掩盖了致命配置缺陷。代价是回溯排查脚本、备份并修复真实 `.env`、重建 API/Worker 镜像并重跑完整实测与重启持久化复验（具体人工耗时待小组成员合入前核实补填）。
- **已落地的可执行改法**：① 修复 `scripts/fill-env-defaults.sh` 对替换串做安全转义并自动修补该已知畸形模式；② 在 `api/internal/config/config.go` 对畸形 `MYSQL_DSN` 显式报错拒启（且不回显凭证），杜绝静默降级内存；③ 新增 `scripts/test-fill-env-defaults.sh` 并绑定为 `make check-env`，写死进 `make check` 强制门禁，保证后续任何环境脚本改动在提交前即被拦截。
