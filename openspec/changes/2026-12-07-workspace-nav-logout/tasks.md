# Tasks: 2026-12-07-workspace-nav-logout

- [x] 1. 新增回归 `web/e2e/workspace-nav.spec.ts`：教师/学生从功能子页跨功能导航、失效会话退出回登录页、未认证深链重定向；先记录修复前红色运行。验证：`npm --prefix web run e2e -- workspace-nav`（修复前预期失败并留存输出）
- [x] 2. 教师/学生侧栏链接改为角色根绝对路由（`web/src/pages/teacher/Home.tsx`、`web/src/pages/student/Home.tsx`）。验证：`npm --prefix web run e2e -- workspace-nav` 导航用例转绿且 `npm --prefix web run build` 通过
- [x] 3. 「退出」在 logout 请求失败时仍清除本地会话并跳转登录页（`web/src/App.tsx`）。验证：`npm --prefix web run e2e -- workspace-nav` 退出用例转绿
- [x] 4. 同步文档：走查记录发现 1、3 标记为已修复并引用本 change；`reports/verification.md` 补充导航回归证据。验证：`grep -n '2026-12-07-workspace-nav-logout' reports/human-evidence/browser-walkthrough-2026-12-07/record.md reports/verification.md`