# CampusClaw 第 11 课项目报告（初稿）

- 仓库：https://github.com/sheepy-yang/CampusClaw_Group
- 演示录屏下载地址：**待填写（尚未上传）**；脚本见 [reports/demo-guide.md](reports/demo-guide.md)。
- 三位成员与仓库贡献（[README](README.md)、[功能映射](reports/verification.md)、成员提供的提交记录）：刘恺骐负责内容生产、备课、预习单、虚拟课堂（`api/internal/content/`、`api/internal/agent/`、`web/src/pages/teacher/Home.tsx`；`23bd8af`、`d14fac5`、`58740c2`、`c46b8b3`）。杨瑾文负责批改、讲评、诊断、作答回放（`api/internal/teaching/modules/evaluation/`、`api/internal/queue/`、`web/src/pages/teacher/Evaluation.tsx`；作者别名 `yjw` 的 `dad435e`、`1777b46`、`b8d590a`，别名归属待本人确认）。刘沛鑫负责复习、追问、课堂聚类、自适应练习（`api/internal/tutoring/`、`mcp-teaching-tools/`、`web/src/pages/student/Tutoring.tsx`），并承担公共收尾：`5accdbf` 密钥脱敏、`1fa1573` 配置与模型隔离、`d6bffd5` 复习修复、`ce1c863` 引用与检索修复、`877a593` 数据库检查、`2eba87a` 质量门禁、`b241689` CI 接线与证据、`19690f1` 格式修复、`33f6df5` Go 工具链修复。提交次数不作为贡献评价。

## 1. 一句话介绍

CampusClaw 面向高校教师和学生，以来源引用、教师确认和服务端班级隔离，将备课、课堂互动、作业评价与课后辅导接成可追溯教学流程；范围见[功能映射](reports/verification.md)。

## 2. AI 写了什么

本轮工程收尾使用 **Codex** 作为 AI Harness；其他成员的工具待本人确认。代码与 OpenSpec 之外，AI 参与形成规则 `AGENTS.md`、`.cursor/rules/*.mdc`；测试 `api/internal/*/*_test.go`、`web/e2e/*.spec.ts`、`scripts/test_*.py`；接口 `docs/openapi.yaml`；[六份审核](reports/review-01.md)（至 `reports/review-06.md`）、[七类清单](reports/checklist.md)和并发/事务/权限 `reports/risk-*.md`；压测 `scripts/load-smoke.py`、`tests/load/core-paths.js`；覆盖率 `scripts/check_coverage.py`；命令编排 `Makefile`、CI `.github/workflows/quality.yml`；说明 `README.md`、`docs/architecture.md`。执行证据在 `reports/automated/`。七类核查为接口、业务、数据库、公共函数、错误处理、安全、性能。Go test、Playwright、k6 是验证工具，并非 AI Harness；各文件具体 AI/人工撰写边界待成员确认。

## 3. 审核记录

[01](reports/review-01.md) 用扫描回归查出令牌脱敏缺陷；[02](reports/review-02.md) 用全量测试定位普通测试误调用真实模型；[03](reports/review-03.md) 用失败回归及 E2E 修复离线复习步骤缺字段；[04](reports/review-04.md) 用 k6 和定向测试修复空 Qdrant 集合搜索 503；[05](reports/review-05.md) 用真实模型 E2E 和回归验证一次有界重试；[06](reports/review-06.md) 用真实教师流程和重启复验修复引用及 DSN 持久化问题。各记录有审核方式、判据、发现、修复和结果；PR `reviewDecision` 为空，只有 Copilot 额度不足的 `COMMENTED`，**无人工 APPROVED**，见[门禁记录](reports/quality-gate.md)。

## 4. 高风险三查

[并发](reports/risk-concurrency.md)：`cd api && go test -race ./internal/content -run '^TestConcurrentPublishIsIdempotent$' -count=10 -v`，十轮通过、无 race 告警。[事务](reports/risk-transaction.md)：独立 `_test` 库执行 `make check-db`，验证强制索引插入失败后的回滚与恢复。[权限](reports/risk-authz.md)：执行该记录中的 API/MCP 定向 `go test` 两条命令，并用 `make e2e` 核查未认证、跨班、教师专属操作和答案隐藏。完整复跑命令及独立库准备见[录屏指南](reports/demo-guide.md)；结论限于已测路径。

## 5. 门禁与演示

已有本地通过证据覆盖 `make check`（含 OpenSpec strict、Go 测试、前端、格式、覆盖率）、`make check-security`、独立库 `make check-db`、`make smoke`、`make e2e`、`make load-smoke`；历史失败与结果见[质量门禁](reports/quality-gate.md)。[PR #1](https://github.com/sheepy-yang/CampusClaw_Group/pull/1) 的 `19690f1` [首次 CI](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47509964531)因 Go 1.27.3 的 GO-2026-6859 漏洞而 security 失败；`33f6df5b596e4351d697d4f76d0950be78008289` 将 CI 和三个容器工具链升至 Go 1.27.4；[修复后 PR CI](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47514276033)四 Job 在合并前均 SUCCESS。`13f7d22762f9cb3c131f74c556400e4fe2b0be95` 于 2026-12-05 20:43:50 北京时间合并；同一 SHA 的 [main CI](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/47521205546)（`quality.yml`，创建于 2026-12-05T12:43:53Z）再次 SUCCESS。无人工 Approve 或历史保护规则拦截证据。录屏先真实运行本报告所列命令，再登录展示三人模块。

## 6. 复盘

一次具体返工是环境初始化误将 DSN 的 `&` 替换成 `parseTime=trueMYSQL_DSN=...`，使 API/Worker 使用内存存储，早期演示数据重启后消失。[审核 06](reports/review-06.md)与[修复记录](reports/automated/env-initialization-2026-12-04.md)记录了定位、修复、回归和重新持久化验证。实际返工耗时、人员投入及代价待成员据实补充。
