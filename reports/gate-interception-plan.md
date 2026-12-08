# 当前强制门禁受控负向验证（待组员执行）

本文件是操作方案，不是实验结果。仅在独立文档 PR 分支操作；临时失败用例只验证 `verify` 必需检查，最终提交不得包含它。下列 Git/GitHub 命令由项目成员本人执行。全程保留原始输出，勿将包含令牌的环境变量或日志归档。

## 1. 建立文档 PR 与红灯

在仓库根目录 PowerShell 中，先确认当前分支及工作区，然后将本轮 README、报告和支撑文档放入独立分支。不要在 main 上执行以下写入。

```powershell
git status --short --branch
git switch -c docs/final-delivery-gate-experiment
@'
package auth

import "testing"

func TestControlledRequiredCheckInterception(t *testing.T) {
    t.Fatal("CONTROLLED_GATE_EXPERIMENT: remove before final merge")
}
'@ | Set-Content -LiteralPath api/internal/auth/gate_interception_test.go -Encoding utf8
git add README.md report.md reports/quality-gate.md reports/gate-interception-plan.md api/internal/auth/gate_interception_test.go
git commit -m "docs: prepare final delivery and controlled gate experiment"
git push -u origin docs/final-delivery-gate-experiment
gh pr create --base main --head docs/final-delivery-gate-experiment --title "Final delivery docs and controlled gate experiment" --body "Controlled gate experiment: the temporary failing auth test must be removed before merge. Review the final green revision only."
```

`api/internal/auth/context_test.go` 的包名为 `auth`。新测试由 `make check` 的 `go test ./...` 运行；CI `verify` 因明确的 `t.Fatal` 变红。其他检查的结果以实际运行为准，不预设四项全红。

## 2. 保存红灯与不可合并证据

```powershell
$pr = gh pr view --json number --jq '.number'
gh pr checks $pr --json name,state,link | Tee-Object -FilePath reports/automated/gate-red-checks.json
gh pr view $pr --json number,url,headRefOid,reviewDecision,mergeStateStatus,statusCheckRollup | Out-File reports/automated/gate-red-pr.json -Encoding utf8
gh api repos/sheepy-yang/CampusClaw_Group/rules/branches/main | Out-File reports/automated/gate-red-rules.json -Encoding utf8
```

等待 CI 结束后执行；记录失败的 run URL、`verify` 日志中 `CONTROLLED_GATE_EXPERIMENT`、PR 当前提交 SHA，以及 GitHub PR 页明确显示的检查阻止合并提示并保存截图。此阶段没有审核人批准，GitHub 也会因缺少 Approve 阻止合并：因此截图和 JSON 必须分别说明“必需检查失败”和“缺少审核”，不能仅凭 `mergeStateStatus=BLOCKED` 归因于 CI。若需单独证明 CI 足以阻止合并，可请非作者组员先批准红灯提交，再抓取一次仍不可合并的状态；推送修复后该批准是否仍适用于最终提交须重新核实，最终仍应由非作者审核最终版。不要尝试点击合并。

## 3. 移除测试并取得绿灯与最终审核

```powershell
Remove-Item -LiteralPath api/internal/auth/gate_interception_test.go
git add -u
git commit -m "test: remove controlled gate experiment"
git push
gh pr checks $pr --watch
gh pr checks $pr --json name,state,link | Tee-Object -FilePath reports/automated/gate-green-checks.json
gh pr view $pr --json number,url,headRefOid,reviewDecision,mergeStateStatus,statusCheckRollup | Out-File reports/automated/gate-green-pr.json -Encoding utf8
Test-Path -LiteralPath api/internal/auth/gate_interception_test.go
git diff --name-only main...HEAD
```

`Test-Path` 应为 `False`；还要在 PR 的最终 Files changed 中确认临时文件无残留。四项检查全部成功、分支已同步 main 后，请非作者组员审核最终提交并正式 Approve，再保存 `gh pr view $pr --json reviews,reviewDecision,headRefOid` 输出。若 main 已前进，先由提交人同步分支并等待新一轮四项检查，最终审核以新 SHA 为准。由提交人在 GitHub 依现有保护规则合并；合并后记录 PR、main run URL、提交 SHA 和时间。

## 4. 归档与报告更新

在最终合并前，把红灯日志/截图、红绿两版 PR JSON、检查列表、最终审核、临时测试已删除的差异清单和合并阻止说明归档到 `reports/automated/`；敏感字段先脱敏。将实测的 run、判据、阻止状态、审核及修复后四项转绿结果写入 `reports/quality-gate.md` 和 `report.md` 第五节，再提交文档证据并等待这次推送的 CI。禁止把计划文字当成已完成结果，禁止放宽规则或修改业务代码。
