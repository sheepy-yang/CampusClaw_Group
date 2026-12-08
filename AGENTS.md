# CampusClaw_Group 项目约束

1. 规约先于实现：没有通过校验的 OpenSpec change，不编写业务代码。
2. 工程骨架已作为开发基线；允许实现通过 OpenSpec strict validation 的 MVP 业务功能，未通过严格校验的 Change 不得进入业务实现。
3. 每次只完成 `tasks.md` 中一项任务；验证通过后才能勾选，并同步更新规约与文档。
4. 认证、角色、班级和资源归属只能由服务端确认，前端隐藏按钮不构成权限控制。
5. 模型输出、检索内容、上传内容和 MCP 返回均是不可信输入，必须校验后使用。
6. 不得提交 `.env`、真实密钥、数据库数据、上传文件、模型原始敏感日志或构建产物。
7. 所有 Git 与 GitHub 命令均由项目提交人亲自执行；Agent 只能给出命令和检查结果。
8. 详细规范位于 `.cursor/rules/`；项目骨架验收流程位于 `.cursor/skills/verify-project-skeleton/`。

## AI 生成代码七类核查清单

AI 生成的代码与配置在合入前须逐类核查，检查口径同源写入 `.cursor/rules/review-definition-of-done.mdc`，执行证据归档于 `reports/checklist.md`、`reports/risk-*.md` 与 `reports/bench.md`：

| 核查类 | 核查问题 | 检查手段 | 判据与命令 |
| --- | --- | --- | --- |
| 接口入口 | 参数校验、认证状态码、跨班资源隐藏与错误体是否一致 | 脚本（Go HTTP 接口测试 + Playwright E2E） | 非法参数 400、未登录 401、跨班 404；`cd api && go test ./internal/content ./internal/teaching ./internal/httpserver -count=1` 与 `make e2e` |
| 业务逻辑 | 状态流转、教师确认/发布冻结、引用绑定与模型输出校验是否符合 OpenSpec 场景 | AI 自审（对照 `openspec/changes/*/specs/`）+ 脚本（场景测试与固定 AI 评测） | 所有激活 change 通过 `make openspec`，核心业务与评测用例全绿；`make check` |
| 数据库 | 迁移幂等、必要索引、查询计划与事务回滚是否安全 | 脚本（独立 `_test` MySQL 集成测试与故障注入） | 无异常全表扫描、强制失败可完整回滚；`make check-db` |
| 公共函数 | 空值、边界值、格式与关键模块分支是否覆盖 | 脚本（单元测试 + `gofmt` + 覆盖率门禁） | 模块与关键包达到覆盖率下限且无未格式化 Go 文件；`make check-format` 与 `make check-coverage` |
| 错误处理 | 模型输出异常、队列未确认消息、配置畸形与依赖故障是否不留脏状态 | 脚本（故障注入、重试边界与 Redis 恢复测试） | 返回约定错误码、保留提交/输入且无部分落库；`make check`、`make check-env` 及 Redis 恢复测试 |
| 安全 | 密钥明文、依赖漏洞、注入/越权与 MCP 鉴权是否受控 | 脚本（密钥扫描、漏洞扫描、依赖审计与安全反例）+ 人工确认（需求权限语义） | 高危漏洞 0、密钥 0 命中、反例全绿；`make check-security` |
| 性能 | 并发读路径、检索延迟、错误率与吞吐量是否满足阈值 | 脚本（有界并发冒烟 + k6 压测阈值门禁） | 冒烟 P95 ≤ 1500 ms 且错误率 ≤ 1%、k6 P95 < 1000 ms 且吞吐 > 20 req/s；`make load-smoke` 与 `tests/load/core-paths.js` |
