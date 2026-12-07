# Proposal: 2026-12-07-workspace-nav-logout

## Why

2026-12-07 浏览器走查（`reports/human-evidence/browser-walkthrough-2026-12-07/record.md` 发现 1、3）确认两个前端缺陷：教师/学生工作台侧栏使用相对 `<Link to>`，从功能子页跳转其他功能会拼出未匹配路由并落到占位文案；会话已失效时顶栏「退出」因 logout 请求抛错而不跳转，用户被困在显示 unauthorized 的页面。两者均影响演示与真实使用的主路径可达性。

## What

- 侧栏导航改为角色根路径下的绝对路由（`/teacher/<section>`、`/student/<section>`），保证从任意工作台路由点击均到达目标功能。
- 「退出」在 logout 请求失败（含会话已失效）时仍清除本地会话并跳转登录页。
- 新增 Playwright 回归 `web/e2e/workspace-nav.spec.ts`：双角色跨功能导航、失效会话退出、未认证深链重定向。

## Out of scope

- 会话存储模型（localStorage 单浏览器单会话）保持不变，作为已知限制记录，不在本 change 修改。
- 服务端认证、角色与班级隔离逻辑不变；本 change 仅前端导航与会话清理 UX。
- 刘沛鑫 / 刘恺骐 模块功能不变。