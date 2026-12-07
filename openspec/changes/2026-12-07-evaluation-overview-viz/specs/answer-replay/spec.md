# Spec Delta: answer-replay

## ADDED Requirements

### Requirement: Grounded on-load attempt overview

教师打开作答回放审查页时，系统 MUST 在无任何点击的首屏渲染本班最近 attempt 列表（attemptId 即提交 id），含提交时间、快照数与状态；点选某 attempt 后 MUST 复用现有只读时间线接口，且 similarity 的 `verdict` 保持 null。

#### Scenario: Attempt list on first paint

- **Given** 本班存在已落库提交且教师已认证
- **When** 教师打开作答回放审查页且未输入任何 id
- **Then** 页面按提交时间倒序列出 attempt（id、学生、时间、快照数、状态），数据来自 `GET /api/v1/skills/multimodal-grade`

#### Scenario: Click to load existing timeline

- **Given** 概览列表已渲染
- **When** 教师点选一个 attempt
- **Then** 页面以该 attemptId 调用现有 `GET /api/v1/skills/answer-replay/{id}/timeline` 展示时间线，不新增写操作

#### Scenario: Empty attempt list

- **Given** 本班没有任何提交
- **When** 概览加载完成
- **Then** 显示空态提示与手动输入入口，不虚构 attempt