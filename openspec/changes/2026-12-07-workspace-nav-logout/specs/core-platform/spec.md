# Spec: core-platform

## ADDED Requirements

### Requirement: Workspace navigation resolves from any workspace route

系统 MUST 保证已认证用户从任意工作台路由点击侧栏功能链接后到达该功能的规范路由并渲染对应功能面板，不得因当前路由拼接产生未匹配路径。

#### Scenario: Teacher cross-section navigation from a section page

- **Given** 教师已认证且当前位于 `/teacher/grade`
- **When** 点击侧栏「班级讲评」
- **Then** 浏览器路由为 `/teacher/review` 且渲染班级讲评面板，而非占位文案

#### Scenario: Student cross-section navigation from a section page

- **Given** 学生已认证且当前位于 `/student/attempt`
- **When** 点击侧栏「主观题图片提交」
- **Then** 浏览器路由为 `/student/multimodal` 且渲染提交表单，而非占位文案

#### Scenario: Unauthenticated deep link still redirects to login

- **Given** 访客未认证
- **When** 直接打开 `/teacher/review`
- **Then** 重定向到登录页，不渲染任何工作台数据

#### Scenario: Unknown nested route keeps placeholder

- **Given** 教师已认证
- **When** 打开未定义的嵌套路由 `/teacher/grade/unknown`
- **Then** 显示占位文案且页面不崩溃

### Requirement: Logout returns to login even when the session is already invalid

系统 MUST 在用户点击「退出」时清除本地会话并回到登录页；服务端撤销请求失败（含会话已失效返回 401）不得阻断本地清理与跳转。

#### Scenario: Logout with a revoked or expired session

- **Given** 本地令牌已被服务端撤销或过期
- **When** 点击顶栏「退出」
- **Then** 本地会话被清除且浏览器回到登录页，不停留在 unauthorized 页面

#### Scenario: Logout with a valid session

- **Given** 会话有效
- **When** 点击顶栏「退出」
- **Then** 服务端撤销该会话、本地清除令牌并回到登录页；旧令牌再调用接口返回 401