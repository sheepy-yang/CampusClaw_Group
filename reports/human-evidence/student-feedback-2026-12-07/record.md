# 学生端反馈与诊断收件箱走查记录 — 2026-12-07（杨瑾文）

Change：`2026-12-07-student-feedback-inbox`（strict validation 通过）。
环境：本机 Compose 全栈 http://localhost:18088；api/worker/web 镜像重建后取证。
背景：诊断 release / 讲评 publish 后服务端单条读取对学生已安全，但学生无列表入口（contents 列表对学生 403），「教师发布 → 学生看到」最后一公里缺失。

## 接口验证（curl 实测）

- `GET /api/v1/skills/diagnosis/mine`（student）：仅返回 stu-1 本人已发布诊断 `diagnosis-29811ce29653ecd5`（studentVisible=true、status=published、mastery 3 条知识点）。
- `GET /api/v1/skills/class-review/published`（student）：仅已发布讲评 `review-8ef3704516518b6c`；payload 与嵌套 review 均不含 `anonymousInputs` / `teacherOnly`。
- 教师调用 mine → 403。
- Go 测试 `TestStudentFeedbackListsScopeAndSanitize`：归属过滤、草稿排除、跨班排除、updatedAt 倒序、脱敏、**列表脱敏不污染存储记录**、他人学生仅见本人、教师 403。

## 截图索引

| 文件 | 内容 |
|---|---|
| 01-stu1-feedback.png | stu-1「反馈与诊断」页：我的学习诊断卡（样本 5；矩阵秩=需支持、高斯消元=混合、高斯消元主观题=需支持 掌握条；趋势文本；发布时间）+ 班级讲评卡（匿名样本 5、大纲 1 条、共性错因 chip、补救建议） |
| 02-stu2-empty-diagnosis.png | student2 同页：诊断区诚实空态「暂无已发布的诊断。教师生成并发布后此处可见。」；班级讲评（班级级已发布）仍可见 |

## 实现要点

- 服务端：`studentContentView` 共享脱敏函数（`handleGetContent` 改调）；`studentFeedbackList` 深拷贝后脱敏、updatedAt 倒序；两个学生 only 列表路由。
- 前端：`web/src/pages/student/Feedback.tsx` 只读页 + 导航「反馈与诊断」+ route-manifest 登记；`LEVEL_META` / `Bar` 移入 `EvalViz.tsx` 复用。
- 回归：`web/e2e/feedback.spec.ts` 2 条（API setup 生成+release+confirm+publish，容忍幂等冲突；学生 UI 可见；隔离与 403；student2 空态）2/2 绿；core+nav 7/7 绿；全量 15/15 绿（`reports/automated/e2e-full-after-student-feedback-2026-12-07.txt`）。

## 局限

- 截图为内置浏览器窄视口全页取证；远程 CI、非作者 GitHub PR 评审与人工教务审批 NOT RUN。

## 2026-12-08 后续说明

- 远程 CI 与 PR #2 非作者审核后来已完成，四项 CI 绿灯与审核记录见 [quality-gate.md](../../quality-gate.md)；PR #3 的受控红→绿记录亦见该文件。上述局限保留为 2026-12-07 当时状态。
- 该 student-feedback 功能当前已接入主流程和门禁：功能、OpenSpec、E2E 与证据已补齐，并已纳入 `Makefile` 的 `CHANGE_IDS`，最终接入由主代理完成核对。
- 2026-12-08 最终接入复跑先发现 `/student/feedback` 路由缺失（13/15，[red log](../../automated/e2e-full-after-student-feedback-repair-2026-12-08.txt)）；补齐学生导航、路由与 route manifest 后全量 15/15 通过（[green log](../../automated/e2e-full-after-student-feedback-route-fix-2026-12-08.txt)）。最终 `make check` 退出 0，见 [gate log](../../automated/make-check-working-tree-20261208T150046Z.txt)。
- 随后远程 CI 在干净数据库上暴露测试 setup 依赖预置提交：`asg-subjective-1` 有效提交不足 5 人，服务端正确返回 `skipped=true`，E2E 14/15（[member-supplied red excerpt](../../automated/e2e-ci-feedback-skipped-red-2026-12-08.txt)）。`feedback.spec.ts` 已改为自建并发布作业、5 个不同学生提交并轮询至 `graded` 后再生成讲评；本机按 CI 的 2 workers 全量复跑 15/15（[green log](../../automated/e2e-full-after-student-feedback-ci-fix-2026-12-08.txt)）。远程复跑仍待执行。
- 人工教务／教学适切性批准仍为 **NOT RUN**；远程门禁通过不替代真人审批。
