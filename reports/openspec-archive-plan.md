# OpenSpec 归档核对与后续方案（2026-12-06）

## 2026-12-08 状态更新

PR #2 的人工审核与远程 CI 已不再待补证：非作者批准、合并及四项 CI 通过记录见 [quality-gate.md](quality-gate.md)。仍未完成的是干净机器复核、未勾选任务的处理和正式归档；本页**没有执行归档，也不能把归档标为完成**。以下保留 2026-12-06 核对基线，并在表格中单列后续状态。

本次只读核对 `openspec/config.yaml`、`CONTRIBUTING.md`、各 `tasks.md`、`Makefile CHANGE_IDS` 与现有本地报告；没有执行归档，也没有改主规约或工程配置。`config.yaml` 的 archive 指引要求 strict validation、干净环境启动和同伴复核。PR #1 已报告合入，但其人工审核明细、最终远程 CI 和干净环境复核记录仍待补证；任务勾选本身不足以证明全部完成定义。

| 分类 | Change | 2026-12-06 当时结论 | 2026-12-08 后续状态 |
|---|---|---|---|
| 有未完成任务 | `2026-10-28-bootstrap-project-skeleton`（6.1–6.3），`2026-11-06-campusclaw-core-paths`（10），`2026-11-06-content-production-classroom`（8） | 保留 active，不勾选、不归档 | 未勾选任务仍待处理；干净机器复核前不归档 |
| 任务均已勾选，待完成定义证据复核 | `2026-11-05-learning-state-review-path`、`yang-evaluation-core`、全部 `2026-12-04-*` 的 14 项、`2026-12-05-go-toolchain-security` | 可列为归档候选；须逐项确认 strict、干净环境、日志及非作者复核，证据不足前不归档 | PR #2 人工审核与远程 CI 已补证；仍须完成干净机器复核，通过前不归档 |
| 模板 | `_template` | 不是实施 change，不归档 | 不变，不归档 |

正式审核后，提交人应在独立归档分支按依赖顺序运行 OpenSpec 1.15.0 的 `archive <change-id>`，逐项检查 delta 合入 `openspec/specs/<capability>/spec.md`，保留归档目录中的原始 `proposal.md`、`design.md`、`tasks.md` 和全部 Scenario。不得使用 `--no-validate`、`--skip-specs` 掩盖冲突。然后从 `Makefile CHANGE_IDS` 移除已归档 ID，更新引用原 `openspec/changes/<id>/` 的报告路径到真实 `openspec/changes/archive/<归档名>/`，核对其他验证入口；严格验证主规约及剩余 active change，再运行 `make check`。若归档工具改变目录命名，以实际产物为准，不能预填虚构路径。提交人与审核者分别检查差异和门禁。本次稳定版本保持原状。
