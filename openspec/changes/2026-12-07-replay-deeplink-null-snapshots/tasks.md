# Tasks: 2026-12-07-replay-deeplink-null-snapshots

## 1. 空安全视图与教师深链

- [x] 1.1 新增 `web/src/components/ReplayTimeline.tsx`（null 安全 + 空态），教师 ReplayPage 改用该视图；`teacher/Home.tsx` 增加 `replay/:attemptId` 路由；概览行改 Link、手动按钮导航深链。验证：build 通过；浏览器点 0 快照行页面存活且显示空态（修复前崩溃取证对照）；深链直接加载；core+workspace-nav E2E 绿。

## 2. 学生只读深链与入口

- [x] 2.1 `student/Home.tsx` 增加 `attempt/:attemptId` 只读视图与错误提示；Attempt 页当前 attempt 与主观题提交结果卡加「查看作答回放」Link。验证：build 通过；学生本人深链可见、他人 id 错误提示且页面存活；E2E 回归绿。

## 3. 回归用例与文档

- [x] 3.1 新增 `web/e2e/replay.spec.ts`（0 快照不崩溃 / 教师深链 / 学生本人及他人）；全量 E2E 与 build；更新 `reports/verification.md` 与证据记录（崩溃复现 + 修复后截图）。验证：全量 E2E 绿、证据落盘、strict validation 通过。

## 4. 教师回放页两栏布局

- [x] 4.1 ReplayPage 改为左列「最近 attempt 概览」、右列加载控件 / 时间线 / 相似证据（`cols replay-cols` + 右列纵排；窄视口单列退化；空态指引文案随方位更新）。验证：build 通过并重建 web 镜像；宽视口截图左概览右详情、点选联动正常；replay+core+nav E2E 绿；strict validation 通过。