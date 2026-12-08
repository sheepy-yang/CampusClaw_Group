# 项目报告 · CampusClaw

- **成员与分工**：刘恺骐（智能命题、备课、预习单、虚拟学生课堂演练；工程骨架、CI、评价模块交叉验收，见 `api/internal/content/`、`api/internal/agent/content_production.go`、`reports/review-08.md`）；刘沛鑫（个性化复习路径、追问式辅导、课堂回答聚类、自适应练习闯关；全组数据库、安全、覆盖率、性能与 CI 门禁、真实模型复验及报告归档，见 `api/internal/tutoring/`、`mcp-teaching-tools/`、`reports/review-01.md` 至 `reports/review-06.md`）；杨瑾文（多模态主观题批改、班级讲评、学习诊断、作答回放与原创性审查；评价工作台、导航与回放修复、辅导模块交叉验收，见 `api/internal/teaching/modules/evaluation/`、`web/src/pages/teacher/Evaluation.tsx`、`reports/review-07.md`）。
- **仓库地址**：https://github.com/sheepy-yang/CampusClaw_Group
- **演示视频下载地址**：[北大网盘 demo.mp4](https://disk.pku.edu.cn/link/AAA5C70725CB9D4E719FA9F846BFC3CB83)（有效至 2028-03-26 20:42）。
- **Harness**：刘恺骐使用 Cursor；刘沛鑫使用 Codex；杨瑾文使用 Cursor + Qoder。
- **支撑记录**：[reports/](reports/README.md)；报告日期：2026-12-08。

## 1. 一句话介绍

CampusClaw 面向高校任课教师和选课学生，解决备课命题与主观题批改重复劳动重、课程资料复用难、课后辅导缺少学情依据的问题（[功能验收](reports/verification.md)）。

## 2. AI 写了什么

业务代码及 OpenSpec 规约由 AI 协作生成；此外 AI 产出如下：

- 规则与清单：`AGENTS.md`、`.cursor/rules/`（含 `review-definition-of-done.mdc`，alwaysApply: true），规定七类核查、开发和安全约束。
- 测试用例：`api/internal/`、`mcp-teaching-tools/internal/` 下的 `*_test.go`（单元、接口、竞态、MySQL/Redis 集成）；`web/e2e/`（师生业务、导航、回放端到端回归）；`api/internal/tutoring/evals_test.go` 与 `reports/automated/yang-llm-test-cases-2026-12-07.jsonl`（固定模型评测用例及输出记录）。
- 评审与三查：`reports/review-01.md` 至 `reports/review-08.md`、`reports/risk-concurrency.md`、`reports/risk-transaction.md`、`reports/risk-authz.md`，记录问题、判据、修复与复验。
- 压测：`scripts/load-smoke.py`、`tests/load/core-paths.js`、`reports/bench.md`（P95、吞吐、失败率）。
- 验证编排：`Makefile`、`.github/workflows/quality.yml`；`scripts/check-secrets.sh`、`scripts/check_coverage.py`、`scripts/test-fill-env-defaults.sh`、`scripts/redact_evidence.py`（密钥、覆盖率、配置回归、证据脱敏）。
- 契约与文档：`docs/openapi.yaml`（接口）；`README.md`（从零部署与验证）；`reports/verification.md`、`reports/quality-gate.md`、`reports/demo-guide.md`（验收、门禁、录屏命令编排）。

七类核查清单见 [AGENTS.md](AGENTS.md)、[review-definition-of-done.mdc](.cursor/rules/review-definition-of-done.mdc)，执行台账见 [reports/checklist.md](reports/checklist.md)。

| 类别 | 核查问题与判据 | 检查手段 |
|---|---|---|
| 接口入口 | 非法参数 400、未登录 401、跨班 404 | 脚本：HTTP 反例 |
| 业务逻辑 | 状态、引用、模型输出符合规约；`make openspec`、`make check` 全绿 | AI 自审＋场景与固定评测 |
| 数据库 | 迁移幂等、索引合理、故障回滚 | 脚本：隔离 MySQL、EXPLAIN |
| 公共函数 | 空值、边界有用例，覆盖率达阈值；`make check-format`、`make check-coverage` | 脚本：单测与覆盖率门禁 |
| 错误处理 | 重试、降级、错误码有断言 | 脚本：故障注入与恢复 |
| 安全 | 高危为零、无密钥泄露、越权注入反例通过 | 脚本：扫描与安全回归 |
| 性能 | 冒烟 P95≤1500ms、错误率≤1%；k6 P95<1000ms、吞吐>20/s | 脚本：`make load-smoke`、`tests/load/core-paths.js` |

## 3. 审核记录

八份独立记录，前六份由 AI 自审或脚本发现问题，后两份包含组员交叉验收；详细命令及用例见各记录。

| 记录 | 手段、对象 | 判据 | 结果 |
|---|---|---|---|
| [01](reports/review-01.md) | AI＋脚本：密钥误报、日志令牌 | 无误报、凭据脱敏 | 修复，扫描与回归通过 |
| [02](reports/review-02.md) | 脚本＋AI：单测误调模型 | 默认离线，真模型显式启用 | 修复，Go 回归通过 |
| [03](reports/review-03.md) | E2E＋AI：复习路径缺字段 | 步骤完整且绑定证据 | 修复，E2E 4/5→5/5 |
| [04](reports/review-04.md) | k6＋AI：空 Qdrant 集合 | 返回空向量、保留关键词检索 | 修复，760 请求零失败 |
| [05](reports/review-05.md) | E2E＋AI：模型输出非法 | 最多重试一次、非法输出不落库 | 修复，真实栈 E2E 5/5 |
| [06](reports/review-06.md) | 脚本＋AI：引用与畸形 DSN | 引用匹配、非法 DSN 拒启、重启不丢数据 | 修复，四项教师功能复验通过 |
| [07](reports/review-07.md) | 杨瑾文人工交叉验收＋脚本：辅导与 MCP | 角色隔离、防泄答案、匿名 | 固定评测用例 `api/internal/tutoring/evals_test.go` 及浏览器七步记录；未新增规则，教学适切性未人工批准 |
| [08](reports/review-08.md) | 刘恺骐人工交叉验收＋脚本：评价与队列 | 零竞态、规约纳管、无坏链 | 发现三项漏检 change，新增 `Makefile` 校验规则并修复坏链；`make check` 通过；审核机安全扫描未全绿 |

## 4. 高风险三查

- **并发（脚本）**：内容并发发布与 16 并发幂等创建；判据为零竞态、幂等一致；PASS。复跑（仓库根目录、Bash）：`(cd api && go test -race ./internal/content -run 'Test(ConcurrentPublishIsIdempotent|StoreRepositorySkillNamesAndConcurrentCreateOrGet)' -count=10 -v)`。见 [reports/risk-concurrency.md](reports/risk-concurrency.md)。
- **事务（脚本）**：独立 MySQL 测试库注入插入失败；断言完整回滚、撤除故障后原子提交；PASS。按 [reports/demo-guide.md](reports/demo-guide.md) 预设独立测试库 `campusclaw_test`、`campusclaw_schema_test` 的 `TEST_MYSQL_DSN`、`TEST_MYSQL_SCHEMA_DSN` 后执行 `make check-db`，禁止指向业务库。见 [reports/risk-transaction.md](reports/risk-transaction.md)。
- **权限（脚本）**：HTTP/MCP 负向测试及跨班 E2E；未登录 401、越权 403、跨班 404、学生视图脱敏且防泄答案；PASS。复跑：`(cd api && go test -race ./internal/content ./internal/teaching ./internal/httpserver ./internal/tutoring -count=1)`、`(cd mcp-teaching-tools && go test ./internal/mcp -count=1)`；跨班 E2E 及详细判据见 [reports/risk-authz.md](reports/risk-authz.md)。

## 5. 门禁与演示

- **验证结果**：`make check` 12 月 8 日退出 0，23 项 OpenSpec strict、Go 测试/vet、构建、覆盖率等通过（[日志](reports/automated/make-check-2026-12-08.txt)）；`make check-security` 12 月 5 日复验零漏洞（[日志](reports/automated/dependency-risk-final-2026-12-05.md)）；`make e2e` 12 月 7 日 [13/13 通过](reports/automated/e2e-full-after-replay-layout-2026-12-07.txt)；`make load-smoke` 100 请求零失败、P95 14.71 ms（历史只读路径，[reports/bench.md](reports/bench.md)）。
- **历史漏洞修复**：[PR #1](https://github.com/sheepy-yang/CampusClaw_Group/pull/1) [红灯](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531) 检出 Go 1.27.3 漏洞 GO-2026-6859；升级 1.27.4 后[四项转绿](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033)，[合并后 CI](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47521205546) 通过。当时没有强制拦截或正式人工 Approve 的证据。
- **人工审核与规则**：[PR #2](https://github.com/sheepy-yang/CampusClaw_Group/pull/2) 由刘沛鑫于 12 月 8 日 10:44:30 Approve，杨瑾文于 11:10:48 合并（北京时间）；[合并前](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47882364697)、[合并后](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47976751863) 四项 CI 通过。main [规则集 28988876](https://github.com/sheepy-yang/CampusClaw_Group/rules/28988876) 要求 PR、一人 Approve、分支最新、禁止非快进推送及四项必需检查；原始证据见[规则](reports/automated/main-rules-2026-12-08.json)、[审核](reports/automated/pr-2-review-2026-12-08.json)。
- **受控拦截实测**：[PR #3](https://github.com/sheepy-yang/CampusClaw_Group/pull/3) 临时失败测试在提交 `8265f4d` 触发[红灯 CI](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/48067749480)：必需 `verify`、`security` 失败（退出码 2），另两项通过；GitHub 显示 `BLOCKED`，同时 `REVIEW_REQUIRED`，不能把阻止状态单独归因于 CI。删除测试后提交 `1841f4c` 的[绿灯 CI](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/48069845211) 四项成功，`Test-Path` 为 False；PR 尚未获批或合并。见[红灯日志](reports/automated/gate-red-failure.txt)、[红灯 PR 状态](reports/automated/gate-red-pr.json)、[绿灯 PR 状态](reports/automated/gate-green-pr.json)、[完整记录](reports/quality-gate.md)。
- **演示录屏**：视频已上传，见报告开头；录制步骤见 [reports/demo-guide.md](reports/demo-guide.md)。本轮未观看或核验成片。

## 6. 复盘

本组复盘选取的最大返工：`scripts/fill-env-defaults.sh` 未转义 MySQL DSN 中的 `&`，配置畸形使 API/Worker 回退至内存存储，重启后早期验收数据丢失。代价为排查配置、重建两个服务镜像、重做四项教师端真实模型业务与重启持久化验收（单项人工工时未独立计时）。修复初始化脚本和 `api/internal/config/config.go` 的非法 DSN 拒启逻辑，新增 `scripts/test-fill-env-defaults.sh` 并接入 `make check-env` 常驻门禁。见 [reports/review-06.md](reports/review-06.md)、[最终复验](reports/automated/final-recheck-2026-12-05.md)。
