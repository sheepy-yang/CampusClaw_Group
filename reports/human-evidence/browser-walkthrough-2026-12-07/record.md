# 杨瑾文模块 · 浏览器走查记录（2026-12-07）

Status: **PASS — 四项技能浏览器走查完成，真实执行记录如下**

## 环境

- 代码：main `65c20f5`（docs: prepare lesson 11 report and demonstration guide），工作区除本记录与截图、`docker-compose.override.yml`、`api/vendor/` 外无改动。
- 运行：`make up` 全量 Compose（api/worker/mcp/mysql/redis/qdrant/minio/nginx/swagger），入口 `http://localhost:18088`；`make smoke` 通过（health 全 up、教师登录 ok）。
- 浏览器：Qoder 内置浏览器（Chromium 内核），教师 `teacher`、学生 `student`（README 公开演示账号）。
- 模型：课程网关 `course-chat`（真实调用，非离线适配器）；讲评与诊断均由真实模型生成。

## 数据准备（如实说明）

- `student2`–`student5` 四份文本提交经 API 创建并确认转写（与 `scripts/yang-frontend-io-smoke.sh` 同路径），用于满足讲评 5 人门槛；提交 ID：`sub-2a5480fedd71652a`、`sub-069040c6a9033a47`、`sub-593766a5e802171b`、`sub-f4842e21e8e18021`。
- `stu-1` 的提交与作答快照全程在学生端浏览器 UI 完成：提交 `sub-514723805a75fcf2`（确认转写后进入 `needs_teacher_review`），快照 attempt `attempt-065802-18`（v1 manual、v2 interval、引用与 AI 声明）。

## 走查结果

### 1. 多模态主观题批改 — PASS

- 学生端「主观题图片提交」提交文本 → 状态 `awaiting_transcription_confirm` → UI 确认转写 → `needs_teacher_review`、得分待教师确认（截图 02）。
- 教师端「多模态批改」刷新列表见 5 份待复核提交；打开 stu-1 详情：流程 stepper（投递落库→转写→学生确认→步骤/首错/建议分→教师复核→定分）、建议分 3.3、置信度 55%（偏低）、错因「与教师发布的评分依据匹配不足」、3 个步骤待核验。
- 教师定分 8.5 + 改分说明 → 提示「已定分：3.3 → 8.5 / 10，前后记录已保留，以教师为准」；改分历史显示 3.3→8.5、说明、`tea-1`、时间（截图 03）。

### 2. 班级讲评 — PASS

- 门槛与匿名化 chips 显示（人数门槛 5 / 送模前匿名化 / 个人对比仅教师）。
- 首次生成因容器 DNS 故障失败：页面如实显示 generationError 与重试指引，内容保持「已匿名化、样本 5、教师可见」——失败路径符合规约（见发现 4）。
- 修复 DNS 后重试：真实模型生成（生成方式 model、模型 course-chat），状态「待教师确认」；讲评大纲/共性错因/对比演示/补救建议四段齐全；送模输入 #1–#5 已剥离姓名。
- 教师确认 → 发布给学生 → 状态「已发布（冻结）」，确认/发布/驳回按钮全部禁用（截图 04）。
- 学生 API 读取 `review-8ef3704516518b6c` 返回 200、status published。

### 3. 学习诊断 — PASS

- stu-1 生成诊断：真实模型；报告「仅教师可见」，趋势声明「按时间顺序提供证据；未从未知结果推断趋势」。
- 三项结论各绑定证据：矩阵秩→ev-2；高斯消元→ev-1/ev-3/ev-4；高斯消元主观题→本次批改新产生的学习事件 `event-f57ab857…`（证据事件共 5 条，含 4 条种子事件）——批改→学习事件→诊断证据链路端到端成立。
- 「教师确认并向学生开放」→ 状态「已对学生开放」（截图 05）；学生 API 读取 `diagnosis-29811ce29653ecd5` 返回 200、status published。

### 4. 作答过程回放与原创性审查 — PASS

- 学生端「作答与回看」：manual v1、interval v2 保存成功；引用（讲义§2/§3）与 AI 使用说明保存成功；时间线回看含 policy「仅定时快照与主动保存，不记录键盘行为」；「发送 keydown」被拒：`only interval|manual allowed (no keylogging)`（截图 01）。
- 教师端粘贴 `attempt-065802-18`：时间线 v1 主动 / v2 定时 + 引用 + AI 声明；拉取相似证据：`verdict = null`，来源「本人历史版本 v1」、相似度 47%、定位「约第9字起」——有证据、无自动违规结论（截图 06）。

## 发现（如实记录；发现 1、3 已按 OpenSpec 流程修复，见下）

1. **侧栏相对链接缺陷（已修复）**：`web/src/pages/teacher/Home.tsx:230` 与学生端 Home 的 `<Link to={to}>` 为相对路径。从功能子页（如 `/teacher/grade`）点击其他功能会拼出 `/teacher/grade/review` 等未匹配路由，落到占位文案。从工作台根路径进入则正常。走查采用「工作台→功能」路径绕过。**修复**：`openspec/changes/2026-12-07-workspace-nav-logout`（strict 校验通过）将侧栏链接改为角色根绝对路由；修复前红色运行 3 失败/1 通过（`reports/automated/workspace-nav-red-2026-12-07.txt`），修复后导航用例转绿（`workspace-nav-task2-2026-12-07.txt`）。
2. **单浏览器单会话**：会话令牌存 localStorage（`web/src/api.ts:7-8`），同浏览器第二个标签页登录其他角色会覆盖第一个标签页的令牌，导致其后续 API 调用 unauthorized。走查改为单标签页顺序登录。
3. **失效会话下退出不动作（已修复）**：顶栏「退出」先 `await logout()` 再跳转；会话已失效时 logout 请求失败抛错，跳转不执行，页面停留并显示 unauthorized。**修复**：同一 change `2026-12-07-workspace-nav-logout` 将退出改为 `try/finally`，失败也清除本地会话并跳转登录页；退出用例转绿，4/4 全部通过（`reports/automated/workspace-nav-green-2026-12-07.txt`）。
4. **容器 DNS 解析课程网关 SERVFAIL**：宿主机可解析（47.93.57.101），Docker 内嵌 DNS 失败，讲评/诊断真实模型调用首次失败。已用未跟踪 `docker-compose.override.yml` 的 `extra_hosts` 固定解析（api/worker），不改仓库跟踪文件、不改 Docker 引擎配置。修复前的失败展示符合「失败写入 generationError、可重试」规约。
5. **API 容器重建后会话失效**：令牌为服务端可撤销会话，重启 api 后旧令牌 unauthorized；演示录屏如重启服务需重新登录。属设计行为，记录以免误判。

## 截图清单

- `01-student-attempt-snapshots.png` 学生快照/声明/时间线/keydown 拒绝
- `02-student-submit-confirm.png` 学生提交与确认转写
- `03-teacher-grade-override.png` 教师批改详情与定分留痕
- `04-teacher-class-review-published.png` 讲评生成、确认、发布冻结
- `05-teacher-diagnosis-released.png` 诊断证据与放行
- `06-teacher-replay-similarity.png` 教师回放时间线与相似证据 verdict=null