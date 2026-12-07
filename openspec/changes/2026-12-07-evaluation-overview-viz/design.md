# Design: 2026-12-07-evaluation-overview-viz

## Context

现有设计语言（`web/src/styles.css`）：蓝绿学术色板（`--accent #1f7a6b`、`--ink #12263a`）、玻璃拟态 panel、badge/chip/meter 体系。问题不在色板而在首屏信息密度与层次：页面打开后大片空白，统计与分布只在操作后出现。

## Goals / Non-Goals

- Goals：首屏即有基于真实数据的概览；统一组件与排版层次；保持现有授权与门槛规约不变。
- Non-Goals：新后端接口、图表库依赖、学生端改动、模型调用前移。

## Decisions

1. **数据来源只用现有 GET**：
   - `GET /api/v1/skills/multimodal-grade`（教师本班提交列表，含 `submittedAt`、`snapshots`、`score`、`errorCause`、`status`、`studentId`、`assignmentId`）；讲评页加 `?assignmentId=` 过滤（smoke 脚本已用）。
   - `GET /api/v1/classes/{classID}/contents?skill=class_review|diagnosis`（教师可列本班历史内容，含 status）。
   - 回放 attemptId 即 submission id（`module.go:911` `"attemptId": sub.ID`），列表点选后复用现有 timeline GET。
2. **共享组件** `web/src/components/EvalViz.tsx`（纯函数组件，无状态）：
   - `StatCards`：大数字统计卡行（总数/均分/待复核/快照数等）。
   - `Histogram`：CSS 柱状得分分布（0–max 分 5 桶），带桶标签与计数，柱高按最大值归一。
   - `HBars`：错因/阶段频次横条（label + count + meter），最多 6 行。
   - `Sparkline`：inline SVG polyline 得分走势（按 submittedAt 排序），无数据时不渲染。
   - `OverviewPanel`：带标题与「只读概览 · 来自已落库数据」徽标的 section 容器。
3. **视觉层次**：概览区置于 page-head 之下、操作区之上；统计卡用白色实底 + 细边框 + 顶部 3px  accent 渐变条；直方图柱用 accent 渐变；panel 增加柔和投影与 hover 微提升；标题加 accent 下划线装饰。全部复用现有 CSS 变量，新增类名以 `ov-` 前缀隔离。
4. **诚实空态**：列表为空时概览显示零计数与「暂无已落库提交」空态条，不渲染假柱假线；诊断页概览标题注明「批改证据概览（诊断证据的一部分），非诊断结论」。
5. **只读保证**：概览 useEffect 只发 GET；生成/确认/发布/定分按钮与门槛逻辑原样保留。

## Risks / Trade-offs

- 首屏多 1–2 个 GET 请求：均为本班已授权列表接口，负载可忽略；失败时概览显示错误提示而不阻塞操作区。
- 纯 CSS/SVG 图表无交互 tooltip：以桶标签与计数文本补足可读性，避免引依赖。

## Migration

无数据迁移；纯前端增量。既有 E2E（core/tutoring/workspace-nav）断言不受影响（新增节点不改动既有按钮文案与路由）。