# Spec Delta: answer-replay

## ADDED Requirements

### Requirement: Crash-free empty replay view

回放时间线视图 MUST 容忍服务端 `snapshots` / `citations` 为 null 或缺失，无快照时显示诚实空态，MUST NOT 因空值崩溃或卸载页面。

#### Scenario: Open an attempt without snapshots

- **Given** 某 attempt 已落库但没有任何保存的版本（服务端返回 `snapshots: null`）
- **When** 教师或学生打开该 attempt 的时间线
- **Then** 页面保持可用并显示「尚无保存的版本」空态与既有 policy 说明，不抛未捕获错误

#### Scenario: Render existing snapshots unchanged

- **Given** 某 attempt 含 manual / interval 快照
- **When** 打开其时间线
- **Then** 按版本顺序展示触发类型、内容与时间，以及引用与 AI 使用说明（如有）

### Requirement: Addressable replay routes with server-side ownership

教师端 MUST 提供 `/teacher/replay/:attemptId` 深链并在挂载时加载该 attempt 时间线；学生端 MUST 提供 `/student/attempt/:attemptId` 只读深链；归属与角色校验 MUST 仍由服务端执行，前端路由不构成权限控制。

#### Scenario: Teacher deep link loads timeline

- **Given** 教师已认证且 attempt 属于本班
- **When** 直接访问 `/teacher/replay/{attemptId}`
- **Then** 页面挂载即加载并展示该 attempt 时间线，概览列表对应行高亮

#### Scenario: Teacher overview row navigates

- **Given** 教师在看回放概览列表
- **When** 点选某 attempt 行
- **Then** URL 变为 `/teacher/replay/{attemptId}` 且时间线加载，浏览器回退可返回概览

#### Scenario: Student reads own attempt only

- **Given** 学生已认证
- **When** 访问本人 attempt 的 `/student/attempt/{attemptId}`
- **Then** 只读展示本人时间线；访问他人 attempt 时服务端拒绝，页面显示错误提示且保持可用，不泄露他人内容

### Requirement: Two-column teacher replay layout

教师回放页 MUST 采用两栏布局：左列为「最近 attempt 概览」（统计卡与 attempt 列表），右列为按 attempt 加载控件、版本时间线与原创性审查证据；窄视口 MUST 退化为单列且概览在前。布局调整 MUST NOT 改变任何请求、权限或数据行为。

#### Scenario: Wide viewport shows overview left and detail right

- **Given** 教师在宽视口打开回放页
- **When** 页面渲染完成
- **Then** 概览位于左列，加载控件 / 时间线 / 相似证据位于右列，点选左列行后右列时间线更新且行高亮

#### Scenario: Narrow viewport collapses to one column

- **Given** 视口宽度不足以容纳两栏
- **When** 页面渲染
- **Then** 退化为单列，概览在前、详情在后，功能不变