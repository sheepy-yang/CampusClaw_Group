# 当前强制门禁受控验证记录（PR #3）

本次是明确标识的门禁实验，临时测试不代表业务缺陷。Git/GitHub 操作均由项目成员执行；此处记录已发生的步骤与仍待完成的审核。完整判据和历史对照见 [quality-gate.md](quality-gate.md)。

| 步骤 | 实际结果 | 原始证据 |
|---|---|---|
| 独立 PR 加入临时失败测试 | [PR #3](https://github.com/sheepy-yang/CampusClaw_Group/pull/3) 红灯提交 `8265f4dd69b902db7ef544a8a6d9c5e6d1133040`；`TestControlledRequiredCheckInterception` 明确输出 `CONTROLLED_GATE_EXPERIMENT` | [失败日志](automated/gate-red-failure.txt) |
| 观察必需检查及阻止状态 | [run 48067749480](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/48067749480)：`verify`、`security` FAILURE，作业退出码均为 2；`containers`、`e2e` SUCCESS。`gh pr checks 3 --required` 确认前两项属必需检查 | [检查](automated/gate-red-checks.json)、[PR 状态](automated/gate-red-pr.json)、[规则](automated/gate-red-rules.json) |
| 区分阻止原因 | 红灯时 `mergeStateStatus=BLOCKED`、`reviewDecision=REVIEW_REQUIRED`；CI 失败与缺少人工审核并存，不能将 `BLOCKED` 单独归因于 CI | [红灯 PR JSON](automated/gate-red-pr.json) |
| 移除临时测试并复跑 | 恢复提交 `1841f4c65075829c47efdb418d3c6f90dafb90ab`；[run 48069845211](https://github.com/sheepy-yang/CampusClaw_Group/actions/runs/48069845211) 四项 SUCCESS。成员报告 `Test-Path` 为 False，`git diff --name-only origin/main...HEAD` 仅见 README、报告及支撑证据 | [检查](automated/gate-green-checks.json)、[PR 状态](automated/gate-green-pr.json)；文件清单命令输出未单独归档 |
| 最终非作者审核与合并 | **未完成**。绿灯 PR 仍为 `REVIEW_REQUIRED`／`BLOCKED`；不能记录 Approve 或已合并 | [绿灯 PR JSON](automated/gate-green-pr.json) |

最终合并前，由非作者组员审核当前最终版本；若分支再更新，复核新提交的四项 CI 与临时测试无残留，再按现有规则合并。将实际审核与合并证据补入记录时，使用真实提交、时间及链接，不预填结果。
