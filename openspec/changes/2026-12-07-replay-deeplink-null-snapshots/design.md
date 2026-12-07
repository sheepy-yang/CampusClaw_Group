# Design: 2026-12-07-replay-deeplink-null-snapshots

## Context

服务端 timeline 响应允许 `snapshots: null` / `citations: null`（Go nil slice 序列化为 null）。前端类型声明为数组并直接 `.map`，导致无快照 attempt 触发整页崩溃。路由层教师回放仅有 `replay` 一级，学生仅有 `attempt` 一级，深链落 catch-all。

## Decisions

1. **空安全在视图层**：新增 `web/src/components/ReplayTimeline.tsx`，导出 `Timeline`/`Snapshot` 类型与 `ReplayTimelineView({ timeline })`。内部一律 `(timeline.snapshots || [])`、`(timeline.citations || [])`；空列表渲染 `empty-hint`「该 attempt 尚无保存的版本。学生端保存 manual / interval 快照后此处可见。」保留 policy 与 aiUsageNote 展示。教师页与学生页共用该视图，删除教师页内联时间线 JSX。
2. **教师深链**：`teacher/Home.tsx` 增加 `<Route path="replay/:attemptId" element={<ReplayPage />} />`（与 `replay` 同组件）。ReplayPage 用 `useParams` 读 attemptId：`useEffect([param])` 同步 state 并加载 timeline；概览行渲染 `<Link to={/teacher/replay/${s.id}}>`（保留 active 高亮）；手动按钮 `navigate()` 到深链。相似证据仍按 state 中 attemptId 拉取，行为不变。
3. **学生深链**：`student/Home.tsx` 增加 `<Route path="attempt/:attemptId" element={<AttemptReplay />} />`；新组件挂载 GET 本人 timeline，失败（404/403）显示 Notice 错误文案「attempt 不存在或不属于当前学生」，不崩溃；只读，无写入按钮；提供返回「作答与回看」链接。入口：Attempt 页当前 attemptId 卡片加 Link；Home.tsx 主观题提交结果卡加 Link「查看作答回放」（submission.id 即 attemptId）。
4. **回归**：`web/e2e/replay.spec.ts` 三例：教师点 0 快照行后页面存活且显示空态；教师深链直接加载含快照 attempt 时间线；学生深链本人可见、他人 id 显示错误提示且页面存活。
5. **两栏布局**：ReplayPage 用既有 `.cols` 模式包一层 `cols replay-cols`：左列 OverviewPanel（统计卡 + attempt 列表，列表 `max-height` 内滚动），右列 `grid` 纵排加载控件、版本时间线、原创性证据（原右半区内部 `.cols` 取消）。`replay-cols` 左列 `minmax(300px, 360px)`；≤900px 沿用 `.cols` 单列退化。仅 JSX 结构与 CSS，无请求 / 状态 / 权限变化；空态指引文案随方位更新（下方→右侧、上方→左侧）。

## Risks / Trade-offs

- 路由参数进入 URL：attemptId 本就在教师列表可见，无新增泄露；学生他人 id 由服务端 404 兜底。
- 共享视图组件迁移教师内联 JSX：保持既有 badge/policy/citations 展示不变，E2E 与截图比对。