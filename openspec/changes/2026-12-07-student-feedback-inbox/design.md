# Design: 2026-12-07-student-feedback-inbox

## Context

学生单条读取已安全：`handleGetContent` 对学生要求 published；诊断另要求 `payload.studentId == 调用者`；讲评剥离顶层与嵌套 `anonymousInputs` / `teacherOnly`；题目剥离 answer/explanation。但列表接口对学生 403（preview_sheet 除外），学生 UI 无入口发现已发布反馈。

## Decisions

1. **共享学生视图**：抽 `studentContentView(c store.ContentRecord, p auth.Principal) (store.ContentRecord, bool)`：未 published → false；诊断 studentId 不匹配 → false；讲评删顶层与嵌套 `anonymousInputs`/`teacherOnly`；questions 删 answer/explanation。`handleGetContent` 改调该函数，行为不变。
2. **列表接口**：`authJSON` 注册 `GET /api/v1/skills/diagnosis/mine` 与 `GET /api/v1/skills/class-review/published`；handler 内 `p.Role != student` → 403。`store.Default.ListContents(p.ClassID, skill)` 后逐条过 `studentContentView`；诊断再显式过滤 `payload.studentId == p.UserID`（与 helper 双保险）。按 `UpdatedAt` 倒序；返回 `[]ContentRecord`，与单条读取同构。班级取自 principal，跨班不可达。
3. **学生页**：`web/src/pages/student/Feedback.tsx` 挂载并发两个 GET；两个 `OverviewPanel`：诊断卡（sampleCount chip、mastery 行 = kp + level chip + `Bar(pct,100)`、trend 文本）与讲评卡（outline 有序列表、commonCauses chips、inputCount 匿名样本 chip）。空态：「暂无已发布的诊断。教师生成并发布后此处可见。」/「暂无已发布的班级讲评。」只读，无写按钮。`student/Home.tsx` 导航加 `feedback`。
4. **复用**：`LEVEL_META`、`Bar` 从 `Evaluation.tsx` 移入 `EvalViz.tsx` 导出；`Evaluation.tsx` 改 import，展示不变。
5. **回归**：Go teaching 包新增 handler 测试；`feedback.spec.ts`：教师 API 生成 + release 诊断、生成 + confirm + publish 讲评（容忍幂等冲突），学生 UI 断言可见、student2 诊断空态、API 层教师 403 与他人隔离；全量 E2E。

## Risks / Trade-offs

- 列表暴露面 = 单条读取已允许内容的集合，同一脱敏函数保证一致；草稿 / 未 release 永不入列表。
- 幂等 setup：诊断 contentID 为证据键、讲评按 assignment 复用，重复运行 e2e 时 release/confirm/publish 可能冲突，测试容忍 200/409。