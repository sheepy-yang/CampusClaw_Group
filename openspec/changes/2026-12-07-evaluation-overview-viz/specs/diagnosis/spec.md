# Spec Delta: diagnosis

## ADDED Requirements

### Requirement: Grounded on-load diagnosis evidence overview

教师打开学习诊断页时，系统 MUST 在无任何点击的首屏渲染所填学生的已落库批改证据概览（提交数、按时间排序的得分走势、错因分布）与本班历史诊断内容列表，并 MUST 明确标注其为证据概览而非诊断结论；概览 MUST 不触发模型调用。

#### Scenario: Evidence overview on first paint

- **Given** 教师已认证且默认学生存在已落库提交
- **When** 教师打开学习诊断页且未点击生成按钮
- **Then** 页面显示该学生提交数、得分走势与错因分布，数据来自服务端提交列表，且标题注明「证据概览，非诊断结论」

#### Scenario: Prior diagnoses listed without generation

- **Given** 本班已存在历史诊断内容
- **When** 诊断页首屏加载
- **Then** 通过 `GET /api/v1/classes/{classID}/contents?skill=diagnosis` 列出历史诊断及其状态，且不发起任何生成请求

#### Scenario: Student without submissions

- **Given** 所填学生没有任何已落库提交
- **When** 概览渲染
- **Then** 显示零计数与空态提示，不渲染虚构走势；3 条证据门槛与生成流程保持不变