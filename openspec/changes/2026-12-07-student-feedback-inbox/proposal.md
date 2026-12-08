# Proposal: 学生端反馈与诊断收件箱

## Why

杨瑾文的诊断「release → 学生可见」与讲评「publish → 学生可读」在服务端单条读取（`GET /api/v1/contents/{id}`）已做归属与脱敏校验，但学生没有列表入口：`handleListContents` 对学生仅放行 preview_sheet（其余 403），前端无法发现 contentId，「教师发布 → 学生看到」的最后一公里在学生端缺失。

## What Changes

- 服务端新增两个学生归属列表接口，复用既有学生视图脱敏：`GET /api/v1/skills/diagnosis/mine`、`GET /api/v1/skills/class-review/published`；教师角色 403。
- 将 `handleGetContent` 的学生视图逻辑抽为共享函数，单条与列表语义保持一致，不新增暴露面。
- 学生端新增 `/student/feedback` 只读页与导航「反馈与诊断」：我的已发布诊断（知识点掌握条、样本数、趋势）与已发布班级讲评（大纲、共性错因、匿名样本数）；空态诚实提示。
- `LEVEL_META` 与 `Bar` 移入 `EvalViz.tsx` 供教师 / 学生页复用。
- 测试：Go handler 归属 / 脱敏 / 草稿排除 / 教师 403 测试；`web/e2e/feedback.spec.ts`；浏览器走查证据。

## Impact

- Capabilities：`diagnosis`、`class-review` 的学生可见路径补全。
- 既有教师接口、生成门槛（诊断 3 条 / 讲评 5 份）、匿名化与发布冻结规约不变。
- 不改动认证与归属判定位置：仍全部在服务端。