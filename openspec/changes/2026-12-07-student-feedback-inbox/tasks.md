# Tasks: 2026-12-07-student-feedback-inbox

## 1. 服务端学生归属列表

- [x] 1.1 抽 `studentContentView` 共享函数（`handleGetContent` 改调）；新增 `GET /api/v1/skills/diagnosis/mine` 与 `GET /api/v1/skills/class-review/published`（学生 only、updatedAt 倒序、复用脱敏）；Go handler 测试覆盖归属 / 草稿排除 / 脱敏 / 教师 403。验证：`go test ./internal/teaching/...` 绿。

## 2. 学生反馈页

- [x] 2.1 新增 `web/src/pages/student/Feedback.tsx` 与导航「反馈与诊断」；`LEVEL_META` / `Bar` 移入 `EvalViz.tsx`；build + web 镜像重建；浏览器取证（stu-1 见已发布诊断与讲评、student2 诊断空态）。验证：截图落盘、core+workspace-nav E2E 绿。

## 3. 回归与文档

- [x] 3.1 新增 `web/e2e/feedback.spec.ts`（API setup + 学生 UI + 隔离 / 403）；全量 E2E；更新 `reports/verification.md` 与证据记录；strict validation。验证：全量 E2E 绿、证据落盘、strict 通过。