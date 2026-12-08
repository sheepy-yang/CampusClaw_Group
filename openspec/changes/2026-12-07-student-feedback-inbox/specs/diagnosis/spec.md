# Spec Delta: diagnosis

## ADDED Requirements

### Requirement: Student-scoped released diagnosis list

服务端 MUST 提供 `GET /api/v1/skills/diagnosis/mine`（仅学生角色），只返回调用者班级内 `payload.studentId` 等于调用者、status 为 published 且学生可见的诊断内容；MUST NOT 返回他人诊断或未发布 / 未 release 的内容；教师角色 MUST 收到 403。学生反馈页 MUST 以该接口只读渲染掌握度与样本数，空时显示诚实空态。

#### Scenario: Owner student lists own released diagnosis

- **Given** 教师已为 stu-1 生成并发布（release）一份诊断
- **When** stu-1 调用 `GET /api/v1/skills/diagnosis/mine`
- **Then** 列表包含该诊断（含 mastery 与 sampleCount），学生反馈页渲染对应知识点掌握条

#### Scenario: Other students and drafts excluded

- **Given** 班级内另有 stu-2 的已发布诊断与 stu-1 的未发布诊断
- **When** stu-1 调用同一接口
- **Then** 列表既不含 stu-2 的诊断，也不含未发布内容

#### Scenario: Teacher forbidden

- **Given** 教师会话
- **When** 调用 `GET /api/v1/skills/diagnosis/mine`
- **Then** 返回 403