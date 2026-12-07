# Proposal: 2026-12-07-replay-deeplink-null-snapshots

## Why

走查复现两个缺陷（2026-12-07，教师 demo 会话，http://localhost:18088）：

1. 作答回放页点选「0 快照」的提交后整页白屏：服务端对无快照 attempt 返回 `snapshots: null`、`citations: null`（实测 `GET /api/v1/skills/answer-replay/sub-2a5480fedd71652a/timeline` → 200 且 snapshots=null），前端 `timeline.snapshots.map` 抛 `TypeError: Cannot read properties of null (reading 'map')`，React 卸载整棵树（控制台错误已取证）。
2. 回放没有可寻址路由：深链 `/teacher/replay/{attemptId}` 落入 catch-all「从左侧选择一项技能开始。」，不加载任何回放内容；学生端「作答与回看」只能新建快照，无法点进已有 attempt 查看自己的回放时间线。

## What Changes

- 新增共享只读组件 `ReplayTimeline`：对 `snapshots`/`citations` 为 null/缺失做空安全渲染，无快照时显示诚实空态（「该 attempt 尚无保存的版本」），不再崩溃。
- 教师端：新增路由 `/teacher/replay/:attemptId`，挂载即按参数加载时间线（服务端归属校验不变）；概览列表行改为 Link 指向该深链；手动输入「查看时间线」也导航到深链，URL 可分享、可回退。
- 学生端：新增路由 `/student/attempt/:attemptId`，只读展示本人 attempt 时间线（服务端拒绝他人 attempt → 错误提示而非崩溃）；「作答与回看」当前 attempt 与主观题提交结果卡提供「查看作答回放」入口链接。
- 新增 `web/e2e/replay.spec.ts` 回归：0 快照点选不崩溃、教师深链加载、学生本人/他人 attempt 行为。

## Out of Scope

- 不改服务端接口与返回形状（null 由前端容忍）；不改快照写入策略、相似证据 verdict=null、归属校验。
- 不新增学生 attempt 列表接口；学生入口仅来自本人提交/当前 attempt 的 id。

## Impact

- 受影响 capability：`answer-replay`（ADDED 空安全与可寻址路由要求）。
- 受影响代码：新增 `web/src/components/ReplayTimeline.tsx`、`web/e2e/replay.spec.ts`；修改 `web/src/pages/teacher/Evaluation.tsx`、`web/src/pages/teacher/Home.tsx`、`web/src/pages/student/Home.tsx`。
- 证据：崩溃复现控制台记录、修复后截图、replay E2E 与全量回归。