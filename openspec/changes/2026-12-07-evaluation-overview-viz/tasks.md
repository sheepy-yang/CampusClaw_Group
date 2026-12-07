# Tasks: 2026-12-07-evaluation-overview-viz

## 1. 共享可视化组件与批改页首屏概览

- [x] 1.1 新增 `web/src/components/EvalViz.tsx`（StatCards / Histogram / HBars / Sparkline / OverviewPanel）与 `web/src/styles.css` 概览样式；GradePage 首屏渲染提交总数、阶段分布、得分直方图、均分、待复核数。验证：`npm --prefix web run build` 通过；重建 web 容器后浏览器首屏截图确认概览可见且数值与接口一致；`workspace-nav` 与 `core` E2E 保持绿。

## 2. 讲评页准备度概览

- [x] 2.1 ReviewPage 挂载即默认选中作业并拉取 `?assignmentId=` 提交列表与 `contents?skill=class_review`，渲染门槛进度、得分分布、错因频次与历史讲评列表。验证：build 通过；首屏截图（含低于门槛诚实提示）；E2E 回归绿。

## 3. 诊断页证据概览

- [x] 3.1 DiagnosisPage 挂载即按默认学生拉取提交列表与 `contents?skill=diagnosis`，渲染「证据概览，非诊断结论」标注的提交数、得分走势、错因分布与历史诊断列表。验证：build 通过；首屏截图；E2E 回归绿。

## 4. 回放页 attempt 概览

- [x] 4.1 ReplayPage 挂载即拉取本班提交列表渲染最近 attempt（时间倒序、快照数、状态），点选回填 attemptId 并走现有 timeline GET。验证：build 通过；首屏与点选后截图；E2E 回归绿。

## 5. 文档同步与全量回归

- [x] 5.1 更新 `reports/verification.md` 与走查记录，归档四页首屏截图证据；运行全量 E2E（core / tutoring / workspace-nav）与 `npm --prefix web run build`，记录结果。验证：9/9 E2E 绿、build 通过、证据文件落盘。