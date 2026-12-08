# 个性化辅导与课堂互动验收路径

> **顶部状态提示（2026-12-08）：** 本文件主体是 2026-12-01 历史维护记录，保留当时的失败与 NOT RUN 事实。当前辅导模块 E2E、真实模型走查和 CI 状态见 [reports/verification.md](../reports/verification.md)、[reports/review-07.md](../reports/review-07.md)、[reports/quality-gate.md](../reports/quality-gate.md)；不要把历史 NOT RUN 当作当前状态。

## 最终回归补充（2026-12-01）

本轮不新增业务功能。修改 `api/internal/teaching/llm_case_catalog_test.go`：普通测试固定使用 `OfflineClient` 且不读取 `.env`、不写模型结果文件；只有显式设置 `CAMPUSCLAW_REAL_LLM_TEST=1` 才运行真实模型评测并保存结果。修改 `api/internal/teaching/pipeline_test.go`：虚拟课堂对话经过持久化后是 `[]any`，测试现在同时接受内存表示与持久化表示，仍要求恰好三轮且每轮含角色、话语、教师回应和教案依据。未修改其他组员的生产业务实现。新增 `web/e2e/tutoring.spec.ts`，覆盖学生练习与状态读取、复习步骤、追问答案释放，以及五名学生回答、教师关闭恢复和匿名聚类；该文件已由 Playwright `--list` 识别，但尚未在完整服务上执行。

| 验证 | 状态 | 实际命令与结果 |
| --- | --- | --- |
| 两项失败测试定向复验 | PASS | Docker Go 1.24.2：`go test ./internal/teaching -run 'TestYangLLMCaseCatalog|TestVirtualClassroomUsesConfirmedLessonDurableTaskAndIdempotency' -count=1 -timeout 120s` |
| 普通全量 API 测试 | PASS | Docker Go 1.24.2：`go test -timeout 120s ./...`，包括 `internal/teaching` 在内全部包通过；真实模型评测未混入此结果 |
| 前端生产构建 | PASS | `npm --prefix web run build`，TypeScript 与 Vite 均通过 |
| Playwright 测试发现 | PASS | `npm --prefix web run e2e -- --list`，识别 2 个文件共 5 项测试 |
| Playwright 业务执行 | BLOCKED | `docker compose config --quiet` 因本地 `.env` 缺少 `MINIO_ROOT_USER` 无法展开；未启动服务，不把 `--list` 当成业务执行 |
| MCP 独立服务真实 HTTP | PASS | 临时本机服务：`initialize` 返回协议版本、`tools/list` 返回 3 个工具、`formula_verify` 的 `tools/call` 返回 `verified=true`、错误 Token 返回 HTTP 401、缺少参数返回 `INVALID_TOOL_ARGUMENTS`；日志有成功及失败工具调用审计。临时容器已停止 |
| API 到 MCP 权限与服务不可用联调 | NOT RUN | Compose 未启动；MCP 独立服务结果不代表 API 主体权限或降级链路已通过 |
| Compose、MySQL 持久化及登录演示 | BLOCKED | 本地 `.env` 缺少 `MINIO_ROOT_USER`，`docker compose config --quiet` 失败，服务未启动 |
| OpenSpec strict | PASS | `2026-11-05-learning-state-review-path` 与 `2026-11-06-content-production-classroom` 均返回 valid |
| 前端依赖审计 | PASS | `npm --prefix web audit --audit-level=high --offline` 返回 0 vulnerabilities（仅基于本机缓存） |
| `scripts/check-secrets.sh` | BLOCKED | Windows `bash` 启动 WSL 返回 `Wsl/Service/CreateInstance/E_ACCESSDENIED`；脚本本身未执行 |
| Git 检查 | NOT RUN | `AGENTS.md` 要求全部 Git 命令由项目提交人执行 |

完整演示仍需先由提交人补齐本地 Compose 配置，再启动服务并运行 `npm --prefix web run e2e`。学生路线：登录→学习状态→练习产生事件→生成并完成复习步骤→追问式辅导并请求解析→刷新读取会话。教师路线：登录→创建课堂互动→五名本班学生分别回答→刷新人数→关闭互动→分析→查看匿名结果和关闭状态。现阶段四项技能的 Go 主路径及前端构建可验证，**完整部署演示尚未通过**。

## 2026-12-01 维护检查记录

### 连续维护：7.2

追问模型输入现在只保留按时间顺序排列的最近四轮历史（`api/internal/tutoring/model.go`），并新增边界单测（`model_test.go`）。现有后端实现已具备服务端答案释放规则、模型问题校验、本人会话恢复接口和页面会话恢复逻辑；本轮未改动这些路径。`go test ./internal/agent ./internal/tutoring` 在 Go 1.24.2 Docker 镜像中 **PASS**，`gofmt -l` 无输出。提交人随后用 lockfile 成功安装前端依赖；Agent 在授权环境复跑 `npm --prefix web run build` **PASS**。7.2 已勾选。

### 连续维护：7.3

核查现有 `adaptive.go`：首题只选已验证 medium 题；目标难度缺失时记录 `fallback_available_difficulty` 并让持久状态与实际题目一致；练习会话有本人查询接口和前端刷新恢复。`go test ./internal/tutoring -run TestAdaptivePractice -count=1` **PASS**；前端构建 **PASS**。本项未改代码，7.3 已勾选。

### 连续维护：7.4

核查现有 `classroom.go`：按学生去重、状态接口去除原始回答、五人门槛、关闭后查询和重试、匿名典型回答及服务端成员校验均有实现。`go test ./internal/tutoring ./internal/httpserver -run 'Classroom|Tutoring' -count=1 -v` **PASS**；实际执行了课堂固定评测、仓库恢复、课堂生命周期、教师状态隐私、小样本与 HTTP 权限测试；前端构建 **PASS**。本项未改代码，7.4 已勾选。

### 连续维护：7.5

`api/internal/tutoring/model.go` 不再为缺失的复习步骤知识点、聚类组 ID 和成员列表补造值，交由现有服务端校验拒绝不完整输出；`model_test.go` 的断言同步收紧。离线适配器仍明确返回确定性分组成员，并以 `deterministic` 模式展示。同步更新了 `design.md`。`go test ./internal/agent ./internal/gateway ./internal/tutoring` **PASS**；OpenSpec strict **PASS**；修改文件 `gofmt -l` 无输出。7.5 已勾选。

### 统一回归与剩余问题

| 项目 | 状态 | 结果 |
| --- | --- | --- |
| API 四包回归 | PASS | Docker Go 1.24.2 中 `go test ./internal/tutoring ./internal/httpserver ./internal/agent ./internal/gateway` 四包通过 |
| MCP 工具单元测试 | PASS | Docker Go 1.24.2 中 `mcp-teaching-tools` 的 `go test ./...` 通过；未运行真实服务间发现与鉴权调用 |
| 全量 API 测试 | FAIL | `go test -timeout 90s ./...` 在其他组员的 `internal/teaching/TestYangLLMCaseCatalog` 因真实外部模型请求超时；`go test -timeout 90s -skip TestYangLLMCaseCatalog ./...` 又在 `TestVirtualClassroomUsesConfirmedLessonDurableTaskAndIdempotency` 失败。两项均未被标为 PASS，也未修改其他组员逻辑。测试会读取项目 `.env`，因此结果与外部模型环境相关 |
| 前端构建 | PASS | 提交人执行 `npm --prefix web ci --include=dev --no-audit --no-fund` 成功；Agent 在授权环境复跑 `npm --prefix web run build`，TypeScript 与 Vite 构建均通过 |
| 前端 E2E | NOT RUN | 尚未启动完整服务栈及运行 Playwright |
| MCP 服务间集成、真实模型集成、Compose 演示 | NOT RUN | 本轮未启动完整服务栈 |

本轮完成度：7.2～7.5 均通过各自规定的 Go 验证及所需前端构建，已按顺序勾选。此前依赖安装受阻是旧状态，已由提交人成功安装并由 Agent 复跑构建纠正。完整课程验收仍需项目提交人运行 Git 检查、真实 MCP 与浏览器演示，以及对 `internal/teaching` 两个外部模型相关测试进行联调。

本轮依据 `AGENTS.md` 的“一次只完成 tasks.md 一项任务”约束，仅核查维护任务 7.1（复习路径有效证据门槛）。`learningState` 仅把 `correct`、`incorrect`、`understood` 计入 `EvidenceCount`；`GenerateReviewPath` 在没有有效证据且没有近期错题时返回 `skipped`，不调用模型。现有 `TestReviewPathSkipsWhenOnlyNonMasteryEventsExist` 覆盖仅有 `completed` 和 `unknown` 活动的情况。该实现及测试已存在，本轮未改动业务代码；使用与 `go.mod` 匹配的 Docker Go 1.24.2 镜像执行定向测试并通过，任务 7.1 已勾选。

| 检查 | 状态 | 实际结果 |
| --- | --- | --- |
| OpenSpec strict（learning-state-review-path） | PASS | `npx --yes @fission-ai/openspec@1.15.0 validate 2026-11-05-learning-state-review-path --strict` 返回 valid |
| `go version`、本机 `gofmt` | BLOCKED | 当前终端找不到 `go` 或 `gofmt` |
| 复习路径定向 Go 测试 | PASS | `docker run --rm -v 'D:\PKU\course\互联网\CampusClaw_Group:/src' -w /src/api golang:1.24.2 go test ./internal/tutoring -run TestReviewPath` 返回 `ok` |
| 指定后端模块测试 | PASS | Docker Go 1.24.2 中运行 `go test ./internal/tutoring ./internal/httpserver ./internal/agent ./internal/gateway`，四包均返回 `ok` |
| `go test ./...` | BLOCKED | 已在 Docker 中执行，已输出的包通过；随后长时间无输出，本轮中止，未取得全量退出码 0 |
| Docker 服务集成测试 | NOT RUN | 未启动项目依赖服务 |
| `git status`、`git diff --check` | NOT RUN | `AGENTS.md` 第 7 条要求项目提交人亲自运行全部 Git 命令 |
| `npm --prefix web ci` | BLOCKED | 受限环境缺少 Vite 缓存；授权重试长时间无输出后中止，依赖未装好 |
| `npm --prefix web run build` | FAIL | 已执行，但 `tsc` 不在当前环境，无法开始编译 |
| MCP 实际发现、鉴权、调用；真实模型集成验证 | NOT RUN | 本轮任务边界内未执行 |
| Playwright E2E、`make verify`、`make check-security` | NOT RUN | Go 与 Docker 环境尚不满足完整验证条件 |

四项技能、共享状态、MCP、前端与内容安全的代码及人工演示路径见下文；本轮没有取得足以判定它们全部 PASS 的运行证据。维护任务 7.2～7.5 尚待逐项修复和验证。提交人需执行 `git status` 与 `git diff --check`。

本文件只列出当前 API 的真实入口和建议的人工走查顺序。所有输出、截图和测试结果必须来自实际运行，不要把示例当作验收证据。

## 1. 启动与登录

在仓库根目录执行：

```bash
make env
make up
make smoke
```

登录入口为 `POST /api/v1/auth/login`，请求体为 `{"username":"...","password":"..."}`，响应中读取 `token`。使用教师和学生两个不同账号分别验收。不要把真实 token 写入报告或仓库。

## 2. 学生端：复习路径

1. `GET /api/v1/learning/state`：确认返回当前学生近 14 天的知识点状态。
2. `POST /api/v1/skills/review-path`：生成 3～5 步复习计划。
3. `GET /api/v1/review-paths/latest`：刷新页面后确认最新计划仍存在。
4. `POST /api/v1/review-paths/{planID}/steps/{stepID}/complete`：完成一步，重复请求确认不会重复记录。
5. 用没有有效学习证据、也没有近期错题的学生账号生成计划，确认返回 `skipped=true`，模型不被调用。仅有 `completed` 或 `unknown` 活动不算有效掌握证据。

## 3. 学生端：追问式辅导

1. `POST /api/v1/skills/socratic-tutor/start`，请求体 `{"questionId":""}`；生产环境没有可用错题时应明确提示先产生错题，不得泄露其他学生题目。
2. `POST /api/v1/skills/socratic-tutor`，请求体 `{"sessionId":"...","reply":"..."}`，逐轮提交回答。
3. `GET /api/v1/tutoring/sessions/{sessionID}`：刷新页面后确认本人会话可恢复。
4. 分别验证连续两轮命中、达到 5 轮、明确要求完整讲解三种答案释放条件。
5. 用另一学生账号读取该 session，确认返回 404；模型不可用时确认历史不被推进。

## 4. 学生端：自适应练习

1. `POST /api/v1/skills/adaptive-practice/start`，请求体 `{"knowledgePoint":"高斯消元"}`。首题必须为已验证的 medium 难度。
2. `POST /api/v1/skills/adaptive-practice/submit`，请求体只包含 `sessionId`、`submissionId` 和 `answerText`；客户端不得提交判题 outcome。
3. 验证连续答对升级难度、概念错误回退前置知识、无前置知识时回到 easy、计算错误保持同级、hard 掌握结束、10 题上限和主动退出。
4. `GET /api/v1/practice/sessions/{sessionID}`：刷新页面后确认未完成练习可恢复。
5. 选择没有 medium 题的知识点，确认返回明确的题库不可用错误，而不是假装从其他难度开始。

## 5. 教师端与学生端：课堂互动

1. 教师 `POST /api/v1/classroom/interactions`，请求体 `{"prompt":"..."}` 创建互动。
2. 学生 `GET /api/v1/classroom/interactions/active` 查询本班开放互动。
3. 学生 `POST /api/v1/skills/classroom-cluster/answer`，请求体 `{"sessionId":"...","text":"..."}` 提交回答；同一学生再次提交应更新原回答。
4. 教师 `GET /api/v1/classroom/interactions/{sessionID}` 刷新回答人数，确认响应不包含原始学生回答。
5. 少于 5 名不同学生时关闭并分析，确认 `skipped=true` 且不调用模型。
6. 至少 5 名不同学生提交后，教师 `POST /api/v1/classroom/interactions/{sessionID}/close`，再 `POST /api/v1/skills/classroom-cluster` 分析。
7. 检查最多 4 类、成员数由后端计算、典型回答已匿名化、聚类不产生分数。模型暂时不可用时刷新页面，确认关闭的互动仍可恢复并重试分析。

## 6. MCP Teaching Tools

1. `GET /api/v1/mcp/tools`：确认宿主发现工具并按当前用户权限过滤。
2. `POST /api/v1/mcp/tools/{tool}/call`：分别验证 `formula_verify`、`assignment_stats`、`student_mistakes`。
3. 验证错误参数、无权限、工具超时和错误 Token；确认每次调用有审计记录，学生只能读取自己的错题。

## 7. 自动化验收

```bash
cd api && go test ./internal/tutoring ./internal/httpserver ./internal/agent ./internal/gateway
npm --prefix web run build
```

最终全组仍需运行根目录的 `make verify`、`make check-security`、`make e2e` 和 `make load-smoke`。本机无法运行的命令必须记录环境限制，不能标记为通过。
