# CampusClaw · 智能教学全流程平台

面向高校任课教师与选课学生，CampusClaw 将课程资料检索、备课命题、作业评价和个性化辅导串成课前、课中、课后的教学闭环。教师可以审核、修改和发布 AI 生成的内容；学生只能访问本人及本班授权资源。

[项目报告](report.md) · [功能验收](reports/verification.md) · [质量门禁](reports/quality-gate.md) · [接口契约](docs/openapi.yaml) · [演示视频（北大网盘）](https://disk.pku.edu.cn/link/AAA5C70725CB9D4E719FA9F846BFC3CB83)

## 1. 功能介绍

| 模块 | 核心功能 | 成员 |
| --- | --- | --- |
| 教学内容生产 | 智能命题、智能备课、智能预习单、虚拟学生课堂演练 | 刘恺骐 |
| 作业评价与分析 | 多模态主观题批改、班级讲评、学习诊断、作答过程回放与原创性审查 | 杨瑾文 |
| 个性化辅导 | 个性化复习路径、追问式辅导、课堂回答聚类、自适应练习闯关 | 刘沛鑫 |

- 教师端：管理班级与讲义，生成并审核教学内容，发布作业，复核评分和诊断，查看课堂回答分析。
- 学生端：阅读已发布内容、提交作业、查看反馈，通过错题与知识点开展复习、追问式辅导和自适应练习。练习基于经验证的题库，不计入正式成绩。
- 安全边界：角色、班级与资源归属由服务端验证；生成结果经过结构与依据校验；相似性审查只展示证据，不自动判定学术不端。

## 2. 从零开始：Docker Compose 一键部署（推荐）

本节用于在个人电脑或隔离的演示环境部署。只需 Git、Bash、Docker 与 Docker Compose v2，不必在宿主机安装 Go、Node.js、MySQL 等业务运行依赖。首次构建需要网络及足够的磁盘空间。建议 4 GB 以上内存（推荐 8 GB），详见 [REQUIREMENTS.md](REQUIREMENTS.md)。

### 2.1 准备环境

- Windows：安装 [Docker Desktop](https://www.docker.com/products/docker-desktop/)（WSL2 后端）与 Git for Windows，启动 Docker Desktop，再打开 **Git Bash**；也可以在已启用 Docker 集成的 WSL2 中执行。
- macOS：安装并启动 Docker Desktop，打开终端。
- Linux：安装 Docker Engine、Compose v2 插件及 Git，确保当前用户有权限连接 Docker daemon。

在终端验证：

```bash
git --version
bash --version
docker version
docker compose version
```

`docker version` 应能显示服务端信息；若仓库为私有仓库，先确保 GitHub 账号具有访问权限。

### 2.2 获取源码

```bash
git clone https://github.com/sheepy-yang/CampusClaw_Group.git
cd CampusClaw_Group
```

以下命令均在仓库根目录的 Bash 中执行。已克隆的仓库无需重复 clone；先检查是否有未提交修改，再同步主干。

### 2.3 启动本地演示环境

```bash
bash ./deploy.sh up
```

脚本自动从 `.env.example` 初始化缺失的 `.env`，调用 `scripts/fill-env-defaults.sh` 补齐本地演示配置，并通过 Docker Compose 构建、启动全部服务。已经配置的非空值应予保留；如已有环境配置，请先备份并检查其用途，不要盲目覆盖。`APP_ENV=local` 且模型网关变量留空时使用离线演示能力；真实模型模式须向有授权的网关提供方取得地址、模型名及密钥，分别填写 `LLM_*` 和 `EMBEDDING_*`，再按下文重建服务。离线模式下不应期待图片转写等真实多模态调用成功。

已安装 GNU Make 的用户也可执行等价入口 `make up`。首次镜像下载和构建可能较慢。默认 Web 入口是 [http://127.0.0.1:18088](http://127.0.0.1:18088)，实际端口以本地 `.env` 的 `APP_PORT` 为准。

### 2.4 验证部署结果

```bash
bash ./deploy.sh status
curl --fail --silent --show-error http://127.0.0.1:18088/health
bash ./deploy.sh smoke
```

若 API 尚未就绪，先查看容器状态和日志，待服务就绪后再执行健康检查和 smoke。`smoke` 用于本地演示环境，检查健康接口及教师登录。若修改了 `APP_PORT`，请相应调整上面的健康检查地址。

| 入口 | 默认地址 |
| --- | --- |
| Web（教师端 / 学生端） | http://127.0.0.1:18088 |
| 健康检查 | http://127.0.0.1:18088/health |
| Swagger 接口文档 | http://127.0.0.1:18088/docs/ |

### 2.5 登录并体验核心流程

以下为仓库提供的本地演示账号，非真实用户。仅在演示类环境中使用。

| 角色 | 用户名 | 演示密码 |
| --- | --- | --- |
| 教师 | `teacher` | `demo123` |
| 学生 | `student` | `demo123` |
| 同班学生 | `student2` 至 `student5` | `demo123` |
| 其他班教师 | `teacher_other` | `demo123` |
| 其他班学生 | `student_other` | `demo123` |

推荐体验：教师登录 → 选择班级与讲义 → 生成并审核备课、试题或预习单 → 发布 → 学生登录查看内容、完成练习或作业 → 教师查看评价与诊断 → 学生开展复习和辅导。

没有配置真实模型网关时，部分功能使用明确标记的离线演示适配器；需要真实模型的能力（例如图片转写）可能明确报错。不要将离线结果当作真实模型评测结果。

## 3. 配置真实模型网关与服务器部署

先初始化配置（需要 GNU Make）：

```bash
make env
```

也可使用 `bash ./scripts/fill-env-defaults.sh` 初始化本地配置。编辑仓库根目录的 `.env`（不要提交或公开该文件），使用实际获得授权的课程模型网关参数：

| 配置项 | 用途 |
| --- | --- |
| `LLM_BASE_URL`、`LLM_API_KEY`、`LLM_MODEL` | 对话及内容生成；多模态能力依赖所选模型和网关支持 |
| `EMBEDDING_BASE_URL`、`EMBEDDING_API_KEY`、`EMBEDDING_MODEL`、`EMBEDDING_DIM` | 讲义向量检索；维度应与模型及向量库配置一致 |
| `APP_ENV`、`APP_PORT` | 运行环境、对外入口端口 |
| `SESSION_SECRET`、`MCP_TOKEN`、`AUTH_USERS_JSON` | 会话签名、MCP 鉴权、非演示用户的 bcrypt 哈希配置 |
| `MYSQL_*`、`REDIS_*`、`QDRANT_*`、`MINIO_*`、`MCP_URL` | 持久化、任务队列、向量库、附件与工具服务 |

准确的键名见 [.env.example](.env.example)，配置要求见 [REQUIREMENTS.md](REQUIREMENTS.md)。不需要把真实密钥填写到 README、前端代码或命令历史中。修改配置后，执行：

```bash
docker compose config --quiet
bash ./deploy.sh restart
bash ./deploy.sh status
```

真实模型是否工作须用实际业务调用验证，容器健康不代表模型调用成功。若曾初始化错误的 `MYSQL_DSN`，应先核对 `.env` 中 DSN 的 `parseTime=true&charset=utf8mb4`，再重建 API 和 Worker，并做重启后的持久化复验；不要将一次健康检查视为数据库持久化验证。

**服务器部署注意事项：** 可以在受控 Linux 主机使用同一套 Compose 脚本启动，但默认演示账号和默认基础设施凭证不适合公网。对外开放前应切换非演示环境，配置 bcrypt 哈希用户、独立强随机密钥及数据库/对象存储口令，设置 HTTPS 反向代理和防火墙、限制入口端口，制定数据备份与恢复方案。默认 Compose 仅发布 Nginx 端口，但宿主机端口可能监听所有接口，演示环境应限制为本机或受信网络访问。此处提供的是部署方法，不声称已经完成生产级公网部署或安全验收。

## 4. 日常运维与故障处理

```bash
bash ./deploy.sh status       # 容器状态
bash ./deploy.sh logs api worker  # 跟随 API 与 Worker 日志（Ctrl+C 退出）
bash ./deploy.sh restart      # 重新构建并重建容器
bash ./deploy.sh down         # 停止并移除容器，保留命名数据卷
bash ./deploy.sh up           # 再次启动；同步代码后也用此命令重建镜像
```

| 现象 | 处理办法 |
| --- | --- |
| Docker daemon 无法连接 | 启动 Docker Desktop 或 Docker Engine，检查 `docker version` |
| 拉取镜像失败 | 检查网络、Docker 镜像访问及代理配置，修复后重新运行 `bash ./deploy.sh up` |
| 18088 端口冲突 | 修改本地 `.env` 的 `APP_PORT`，重启后使用新端口 |
| 页面或健康检查失败 | 查看 `docker compose ps` 和 `docker compose logs --tail=100 api worker nginx`，确认依赖服务就绪 |
| 数据库初始化或连接失败 | 检查本地 DSN、库名、凭证及 MySQL 日志；不要通过回退内存掩盖持久化故障 |
| 模型调用失败 | 确认网关可达、模型标识、密钥权限和额度；区分离线演示与真实网关 |

不要为排查问题直接执行 `docker compose down -v` 或删除数据库卷；这可能清除业务与演示数据。共享日志之前先去除敏感信息。

## 5. 系统架构与代码目录

```text
浏览器（React / TypeScript）
    │
Nginx（统一入口、API 代理、Swagger）
    │
Go API ── 模型 / Embedding 网关
    ├── MySQL：业务数据与审计
    ├── Redis Streams + Worker：异步任务
    ├── Qdrant：讲义向量检索
    ├── MinIO：附件与图片
    └── MCP Server：教学工具、鉴权及审计
```

| 路径 | 用途 |
| --- | --- |
| `api/` | Go API、Worker、业务与持久化测试 |
| `api/internal/content/` | 内容生产 |
| `api/internal/teaching/` | 教学接口与评价模块 |
| `api/internal/tutoring/` | 学习状态与个性化辅导 |
| `web/` | 教师、学生界面及 Playwright E2E |
| `mcp-teaching-tools/` | `formula_verify`、`assignment_stats`、`student_mistakes` |
| `docker-compose.yml`、`deploy.sh`、`scripts/` | 容器编排、部署及工程脚本 |
| `openspec/`、`docs/openapi.yaml` | 规约、接口契约 |
| `Makefile`、`.github/workflows/quality.yml` | 本地验证与 CI |
| `reports/`、`report.md` | 测试、审核、风险核查与课程报告 |

## 6. 开发验证与质量门禁

以下是开发者验证命令，不是单纯启动系统的前置条件。执行前安装 GNU Make、Bash、Go（本项目安全修复后的构建工具链为 1.27.4，具体以最新 Go 模块与 CI 为准）、Node.js/npm（以 CI 与 `web/package.json` 为准）、Python 3、ripgrep 及 Docker Compose。E2E 需安装 Playwright 浏览器。

```bash
make env
make check
make check-security
```

对已经启动的本地演示栈执行：

```bash
make smoke
npm --prefix web ci
(cd web && npx playwright install chromium)
make e2e
make load-smoke
```

Linux 缺少浏览器系统依赖时，可按 Playwright 安装要求补齐（如 `npx playwright install --with-deps chromium`）。真实 MySQL 专项验证见 [reports/risk-transaction.md](reports/risk-transaction.md)，只允许使用两个独立测试库，按记录设置测试 DSN 后执行 `make check-db`，禁止对正式或演示业务库进行故障注入。

GitHub Actions `quality` 包含 `verify`、`security`、`containers`、`e2e` 四项检查；main 分支已配置 PR 人工审核和必需 CI 检查。禁止绕过门禁或直接提交未审核的 AI 代码。详细流程见 [CONTRIBUTING.md](CONTRIBUTING.md)、[AGENTS.md](AGENTS.md) 和 [reports/quality-gate.md](reports/quality-gate.md)。CI 自动验证并不等于自动发布到公网服务器。

## 7. 验收与交付材料

- [项目报告](report.md)：六节课程报告、分工、演示视频及工程证据。
- [七类核查清单](reports/checklist.md)、[功能验收记录](reports/verification.md)、[审核记录目录](reports/README.md)。
- 高风险三查：[并发](reports/risk-concurrency.md)、[事务](reports/risk-transaction.md)、[权限](reports/risk-authz.md)。
- [性能压测](reports/bench.md)、[质量门禁](reports/quality-gate.md)、[自动化原始证据](reports/automated/)。

测试结论以各记录所注明的版本、日期及测试范围为准，不将历史结果视为当前版本的重新测试，也不将只读接口吞吐量视为大模型推理性能。
