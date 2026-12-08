# 作答回放缺陷修复走查记录 — 2026-12-07（杨瑾文）

Change：`2026-12-07-replay-deeplink-null-snapshots`（strict validation 通过）。
环境：本机 Compose 全栈 http://localhost:18088；教师 / 学生 demo 会话；web 镜像每任务重建后取证。
缺陷（用户报告）：「作答过程回放有点bug，不能点进去看实际回放内容，路由有问题」。

## 红证据（修复前）

- `reports/automated/replay-crash-red-2026-12-07.txt`：
  - GET `/api/v1/skills/answer-replay/sub-2a5480fedd71652a/timeline` 返回 200 且 `snapshots: null, citations: null`（Go nil 切片序列化为 null）。
  - 教师点击该 attempt 行后控制台 `TypeError: Cannot read properties of null (reading 'map')`，整页白屏（React 卸载）。
  - 直接访问 `/teacher/replay/{id}` 落入 catch-all，仅显示「从左侧选择一项技能开始。」；学生端无任何查看已保存 attempt 的入口。
- `00-red-blank-after-click.png`：点击 0 快照 attempt 后的白屏截图。

## 绿证据（修复后截图索引）

| 文件 | 内容 |
|---|---|
| 01-green-empty-state.png | 教师点选 0 快照 attempt `sub-2a5480fedd71652a`：URL 变为 `/teacher/replay/sub-2a5480fedd71652a`，页面存活，显示诚实空态「该 attempt 尚无保存的版本。…」，概览列表仍在 |
| 02-green-deeplink-timeline.png | 教师直接打开深链 `/teacher/replay/attempt-065802-18`：挂载即加载时间线 v1 主动 / v2 定时、policy pill、引用 chips，行 active 高亮 |
| 03-green-student-own.png | 学生深链 `/student/attempt/{本人attemptId}`：只读时间线可见本人快照内容，含「返回作答与回看」 |
| 04-green-student-foreign.png | 学生深链他人（student2）attempt：显示「attempt 不存在或不属于当前学生」错误提示，页面不崩溃，他人内容 0 泄漏（服务端 404 判定，前端仅呈现） |
| 05-green-two-column.png | 教师回放页两栏布局（1280 宽视口）：左列「最近 attempt 概览」统计卡 + attempt 列表（选中行高亮、列表内滚动），右列纵排「按 attempt 加载」「版本时间线」「原创性审查证据」；点选左列行右列时间线即时更新 |

## 修复内容

- 新增 `web/src/components/ReplayTimeline.tsx`：null-safe 时间线视图（`snapshots || []`），0 快照显示诚实空态；教师 / 学生共用。
- 教师端 `ReplayPage`：概览行改为 `<Link to="/teacher/replay/{id}">`；`teacher/Home.tsx` 新增 `replay/:attemptId` 路由；`useParams` 挂载即加载。
- 学生端 `student/Home.tsx`：新增 `attempt/:attemptId` 只读回放路由与 `AttemptReplay` 页；作答保存后与多模态提交结果处提供「查看作答回放」入口。
- 两栏布局（任务 4.1，用户反馈「最近 attempt 概览左列，其他东西在右列」）：ReplayPage 用 `cols replay-cols` 包裹，左列概览（`minmax(300px,360px)`、列表 `max-height:62vh` 内滚动），右列纵排加载控件 / 时间线 / 相似证据；≤900px 沿用 `.cols` 单列退化。仅 JSX 结构与 CSS，无请求 / 权限变化；空态指引文案随方位更新。
- 归属校验仍完全由服务端执行（他人 attempt → 404），前端提示不构成权限控制。

## 自动化回归

- 新增 `web/e2e/replay.spec.ts` 4 条：0 快照不崩溃 / 教师深链挂载加载 / 学生本人可见与他人拒绝 / 两栏布局几何（宽视口左概览右详情、点选联动、窄视口单列退化）。
  - 首跑 2 failed / 1 passed：登录 click 后立即 `page.goto` 与异步登录跳转竞态（`ERR_ABORTED` / Guard 重定向）。修复 helper（登录后 `toHaveURL` 等待）后 3/3 绿；布局用例加入后 4/4 绿。
- 每任务 core+workspace-nav 回归 7/7 绿；`npm --prefix web run build` 每任务通过并重建 web 镜像。
- 全量 Playwright 12/12 绿：`reports/automated/e2e-full-after-replay-fix-2026-12-07.txt`；两栏布局后 13/13 绿：`reports/automated/e2e-full-after-replay-layout-2026-12-07.txt`。

## 局限

- 截图为内置浏览器窄视口全页取证；远程 CI、非作者 GitHub PR 评审与人工教务审批 NOT RUN。

## 2026-12-08 后续说明

- 远程 CI 与 PR #2 非作者审核后来已完成，四项 CI 绿灯与审核记录见 [quality-gate.md](../../quality-gate.md)；PR #3 的受控红→绿记录亦见该文件。上述局限保留为 2026-12-07 当时状态。
- 人工教务／教学适切性批准仍为 **NOT RUN**；远程门禁通过不替代真人审批。