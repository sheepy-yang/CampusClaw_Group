# Spec Delta: class-review

## ADDED Requirements

### Requirement: Student-scoped published review list

服务端 MUST 提供 `GET /api/v1/skills/class-review/published`（仅学生角色），只返回调用者班级内 status 为 published 的班级讲评，并剥离顶层与嵌套的 `anonymousInputs` / `teacherOnly` 字段；MUST NOT 返回草稿或未发布讲评；教师角色 MUST 收到 403。学生反馈页 MUST 以该接口只读渲染讲评大纲与共性错因。

#### Scenario: Student reads sanitized published review

- **Given** 教师已确认并发布一份含匿名输入的班级讲评
- **When** 本班学生调用 `GET /api/v1/skills/class-review/published`
- **Then** 列表包含该讲评的 outline / commonCauses，且不含 `anonymousInputs` 与 `teacherOnly`

#### Scenario: Draft review excluded

- **Given** 存在未确认或未发布的讲评
- **When** 学生调用该接口
- **Then** 列表不包含它

#### Scenario: Teacher forbidden

- **Given** 教师会话
- **When** 调用 `GET /api/v1/skills/class-review/published`
- **Then** 返回 403