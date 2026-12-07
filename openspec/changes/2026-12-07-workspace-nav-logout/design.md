# Design: 2026-12-07-workspace-nav-logout

## 依赖方向

仅前端展示层改动：`web/src/pages/teacher/Home.tsx`、`web/src/pages/student/Home.tsx` 的侧栏链接与 `web/src/App.tsx` 的退出处理。不新增 API、不改服务端信任边界；认证与角色仍由服务端 Guard 校验。

## 方案与替代

- 选择：侧栏 `Link to` 使用绝对路径 `/teacher/${section}`、`/student/${section}`。React Router 绝对路径不受当前路由影响，语义与 `route-manifest.ts` 的产品路由清单一致。
- 替代 1：相对 `../<section>`——依赖嵌套层级，子路由加深即失效，弃用。
- 替代 2：`useNavigate` 命令式跳转——增加状态管理复杂度且无收益，弃用。
- 退出：`try { await logout() } finally { clearLocal(); window.location.assign("/") }` 语义——服务端撤销失败不阻断本地清理与跳转；下次登录重新建立会话。

## 失败语义

- logout 网络失败 / 401：本地令牌清除并回登录页；服务端若仍持有旧会话，其限时撤销机制兜底。
- 未认证深链：既有 Guard 重定向登录页，行为不变。
- 未知嵌套路由：仍显示占位文案，不崩溃。

## 信任边界

不变。前端跳转不构成权限控制；所有数据请求仍携带服务端会话令牌并由服务端校验角色与班级。