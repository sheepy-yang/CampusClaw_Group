# 杨瑾文模块 AI 评测重跑记录 — 2026-12-07

- 执行人：杨瑾文（本机代理协助，真实模型网关）
- 命令：`CAMPUSCLAW_REAL_LLM_TEST=1 go test ./internal/teaching -run '^TestYangLLMCaseCatalog$' -count=1`
  - 运行环境：`golang:1.27.4-alpine` 容器，挂载仓库与本机 Go 模块缓存，`--add-host ai-gateway.devops.hello1023.com:47.93.57.101`（绕过容器内 DNS SERVFAIL，与 Compose override 同一 workaround）。
  - 网关：`http-gateway`（真实 course-chat），非 offline-demo。
- 结果：**78/78 通过，0 失败**（其中 31 例真实调用 Chat），测试耗时 97.4s，exit 0。
- 结果文件：`docs/yang-evaluation/llm-case-results.jsonl` / `.md`（生成时间 2026-12-07T07:34:29Z）。
- 历史对照：2026-12-01 运行 75 通过 / 3 失败（`cr-001`、`cr-002`、`cr-003` 因网关 EOF 失败）。本次三例均通过（3315ms / 3066ms / 4282ms），确认此前失败为网关瞬时网络问题而非模块缺陷。
- 历史结果备份：`reports/automated/yang-llm-case-results-2026-12-01.jsonl` / `.md`（重跑前保存）。
- 局限：本记录只覆盖条例内 78 例；人工教学适切性评审仍 NOT RUN。