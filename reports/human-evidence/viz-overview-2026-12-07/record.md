# 首屏概览可视化走查记录 — 2026-12-07（杨瑾文）

Change：`2026-12-07-evaluation-overview-viz`（strict validation 通过）。
环境：本机 Compose 全栈 http://localhost:18088，教师 demo 会话；web 镜像每任务重建后取证。
方法：内置浏览器首屏（不点任何按钮）读取无障碍树 + 全页截图；概览数值用页面内 `fetch` 复算同一 GET 接口比对；空态与点选联动单独取证。

## 截图索引

| 文件 | 内容 | 复算比对 |
|---|---|---|
| 01-grade-overview.png | 批改页首屏：7 提交 / 5 学生 / 已出分 2 / 均分 14.3（满分 20）/ 待复核 4；得分直方图 8–12 与 16–20 各 1；流水线状态条；错因「与教师发布的评分依据匹配不足」×5 | 接口复算 total=7, students=5, scored=2, mean=14.3, review=4, causes={…:5} 一致 |
| 02-review-below-threshold.png | 讲评页首屏默认作业 asg-080336-64：1/5「还差 4 份」诚实提示；历史讲评 1 条（已发布冻结） | subs=1, scores=[20], hist=1(published) 一致 |
| 03-review-threshold-met.png | 切换高斯消元主观题：5/5 已达门槛；均分 8.5；直方图 8–10×1；错因×5；历史讲评可点击 | 与 ?assignmentId=asg-subjective-1 列表一致 |
| 04-diagnosis-evidence.png | 诊断页首屏 stu-1：5 提交 / 已出分 4 / 均分 17.1；得分走势 SVG（8.5,20,20,20 按提交时间）；历史诊断 1 条；标注「证据概览 · 非诊断结论」 | mine=5, scored=4, mean=17.1, hist=1 一致 |
| 05-diagnosis-empty-student.png | 切换 stu-unknown：0 / 0 / — / 空态条「该生暂无已出分提交」「暂无错因记录」，不虚构走势 | 该生无提交，零计数诚实 |
| 06-replay-attempts.png | 回放页首屏：10 attempt 时间倒序、含快照 1、快照总数 2；每行 id/时间/快照数/状态 | 与提交列表 submittedAt/snapshots 一致 |
| 07-replay-timeline-click.png | 点选 attempt-065802-18：输入框回填、active 高亮、时间线 v1 主动 / v2 定时 + policy「仅定时快照与主动保存，不记录键盘行为」+ 引用 chips；仅 GET | 复用现有 timeline 接口，无写操作 |

## 结论

- 四页首屏均无需点击即有基于已落库数据的只读概览；空班级/空学生显示零计数与空态，未编造样本。
- 概览只发 GET；讲评 5 人 / 诊断 3 条门槛、匿名化、发布冻结、verdict 恒 null 等既有规约未改动（生成/确认/发布/定分按钮原样保留）。
- 回归：每任务 core+workspace-nav 7/7 绿；任务 5 全量 9/9 绿（`reports/automated/e2e-full-after-viz-2026-12-07.txt`）；`npm --prefix web run build` 每任务通过。
- 局限：截图为窄视口全页取证（内置浏览器视口所限）；远程 CI 与人工教务审批 NOT RUN。

## 2026-12-08 后续说明

- 远程 CI 与 PR #2 非作者审核后来已完成，四项 CI 绿灯与审核记录见 [quality-gate.md](../../quality-gate.md)；PR #3 的受控红→绿记录亦见该文件。上述局限保留为 2026-12-07 当时状态。
- 人工教务／教学适切性批准仍为 **NOT RUN**；远程门禁通过不替代真人审批。