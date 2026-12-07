# Spec Delta: class-review

## ADDED Requirements

### Requirement: Grounded on-load review readiness overview

教师打开班级讲评页时，系统 MUST 在无任何点击的首屏渲染所选作业的只读准备度概览：有效提交数对照 5 人门槛、得分分布、错因频次，以及本班历史讲评内容列表（含状态）；概览 MUST 不触发模型调用。

#### Scenario: Readiness overview on first paint

- **Given** 教师已认证且本班存在作业与提交
- **When** 教师打开班级讲评页且未点击生成按钮
- **Then** 页面默认选中一个作业并显示该作业提交数与 5 人门槛的对照进度、得分分布与错因频次，数据来自 `GET /api/v1/skills/multimodal-grade?assignmentId=…`

#### Scenario: Prior reviews listed without generation

- **Given** 本班已存在历史讲评内容
- **When** 讲评页首屏加载
- **Then** 通过 `GET /api/v1/classes/{classID}/contents?skill=class_review` 列出历史讲评及其状态，且不发起任何生成请求

#### Scenario: Below threshold shown honestly

- **Given** 所选作业有效提交少于 5 条
- **When** 概览渲染
- **Then** 明确显示当前样本数与门槛差距，不伪造达标状态；生成按钮的既有门槛行为不变