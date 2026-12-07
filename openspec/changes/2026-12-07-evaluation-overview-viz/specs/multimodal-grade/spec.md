# Spec Delta: multimodal-grade

## ADDED Requirements

### Requirement: Grounded on-load grading overview

教师打开多模态批改页时，系统 MUST 在无任何点击的首屏渲染基于已落库提交列表的只读概览（提交总数、流水线阶段分布、得分分布、均分、待复核数），且概览数据 MUST 仅来自服务端 GET 响应。

#### Scenario: Overview on first paint

- **Given** 本班存在已落库的学生提交且教师已认证
- **When** 教师打开多模态批改页且未点击任何按钮
- **Then** 页面显示提交总数、各流水线阶段计数、得分分布直方图与均分，全部数值可由 `GET /api/v1/skills/multimodal-grade` 响应复算

#### Scenario: Honest empty class

- **Given** 本班没有任何提交
- **When** 概览加载完成
- **Then** 显示零计数与明确的空态提示，不渲染虚构样本或假分布

#### Scenario: Overview stays read-only

- **Given** 概览已渲染
- **When** 检查概览触发的网络请求
- **Then** 仅包含 GET 请求，不触发模型调用，不改变任何提交状态；定分与复核仍需教师显式操作