# 第 11 课三分钟演示录屏指南（已录制，2026-12-08 核验）

## 核验状态

- 视频：`demo.mp4`，22,828,839 字节，时长 178.622 秒（2:58.6），1280×720，30.0056 fps，含视频与音轨。
- 分享地址：https://disk.pku.edu.cn/link/AAA5C70725CB9D4E719FA9F846BFC3CB83；有效期至 2028-03-26 20:42。
- 2026-12-08 按 10 秒间隔采样 19 帧，覆盖门禁命令、教师内容生产、学生学习与诊断、教师工作台及最终交付验收矩阵；跨班拒绝仅作为最终矩阵结论出现，未展示实际操作。画面带字幕。
- 本次为元数据与关键帧核验，未逐帧复核；视频中的命令结果以成片和 `reports/automated/` 归档日志为准。完整记录见 [demo-video-verification-2026-12-08.md](human-evidence/demo-video-verification-2026-12-08.md)，联系表见 [demo-video-contact-sheet-2026-12-08.jpg](human-evidence/demo-video-contact-sheet-2026-12-08.jpg)。

## 录制前：准备独立数据库和演示环境

以下在仓库根目录的 Git Bash 执行。服务先由 `make up` 启动；默认入口 `http://127.0.0.1:18088`。使用演示专用数据，避免画面出现 `.env`、密码、令牌或原始模型日志。独立 MySQL 库使用已运行的 Compose MySQL 容器；创建库不会删除演示库。**在录制前**关闭终端回显/录屏，输入本机 Compose MySQL root 密码（与本机 `.env` 的 `MYSQL_ROOT_PASSWORD` 一致），不要把密码写入脚本、报告或视频：

```bash
docker compose exec -T mysql sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot -e "CREATE DATABASE IF NOT EXISTS campusclaw_test; CREATE DATABASE IF NOT EXISTS campusclaw_schema_test;"'
read -r -s -p 'Local MySQL root password: ' MYSQL_TEST_PASSWORD; printf '\n'
export TEST_MYSQL_DSN="root:${MYSQL_TEST_PASSWORD}@tcp(127.0.0.1:3306)/campusclaw_test?parseTime=true&charset=utf8mb4"
export TEST_MYSQL_SCHEMA_DSN="root:${MYSQL_TEST_PASSWORD}@tcp(127.0.0.1:3306)/campusclaw_schema_test?parseTime=true&charset=utf8mb4"
unset MYSQL_TEST_PASSWORD
```

`make check-db` 在同一 Git Bash 会话中通过下方 Go 容器执行：它共享 MySQL 容器的网络命名空间，故两个 DSN 的 `127.0.0.1:3306` 指向**独立测试库**。`sql_rollback_integration_test.go` 拒绝不以 `_test` 结尾的库名，`sql_schema_integration_test.go` 只允许 `campusclaw_schema_test`。若创建库失败或本机密码不符，先修正环境再录制；不要改用演示数据库。`docker run -e` 会把 DSN 放进临时容器环境，录制时隐藏 Docker 细节和凭据；本地测试结束后取消两个变量。

## 完整复跑命令（保留）

与 [report.md](../report.md) 第 4、5 节范围一致。`make check` 已包含 OpenSpec strict、OpenAPI、Go 测试/vet、前端构建/审计、Compose、格式和覆盖率；`make check-security` 另含密钥与依赖安全审计。专项并发和权限命令有独立判据，不能用 `make check` 的普通 Go 测试冒充 race 或定向权限检查。`make smoke`、`make e2e`、`make load-smoke` 针对已启动服务。以下命令保留为完整复跑指南，要求真实运行并显示结果，长等待可标注快进；失败不能剪成通过。

```bash
make check
make check-security
(cd api && go test -race ./internal/content -run '^TestConcurrentPublishIsIdempotent$' -count=10 -v)
docker run --rm --network "container:$(docker compose ps -q mysql)" -v "$PWD:/work" -w /work -e TEST_MYSQL_DSN -e TEST_MYSQL_SCHEMA_DSN golang:1.27.4-alpine sh -lc 'apk add --no-cache make && make check-db'
(cd api && go test ./internal/content ./internal/teaching ./internal/httpserver ./internal/tutoring -run 'Test(HTTPValidationAuthorizationAndConflictErrors|HTTPWorkflowFailureAndCrossClassErrors|SharedContentLifecycleDeniesCrossClassAndNonPublishableRecords|StudentContentViewEnforcesDiagnosisOwnerAndRemovesReviewInputs|EvaluationHTTPClassReviewThresholdAnonymizeAndStudentForbidden|EvaluationHTTPDiagnosisEvidenceReleaseAndCrossClass|TutoringRoutesRequireAuthentication|ReviewPathHTTPRoleValidationAndStrictJSON|MCPHTTPFiltersToolsAndChecksRoleBeforeCall|SocraticTutorRejectsUnsafeInputAndModelAnswerLeak)' -count=1 -v)
(cd mcp-teaching-tools && go test ./internal/mcp -run 'Test(MCPRequiresBearerToken|MCPRejectsMalformedEnvelopeAndTrailingJSON|ToolCallTimeoutIsMappedWithoutLeakingDetails)' -count=1 -v)
make smoke
make e2e
make load-smoke
unset TEST_MYSQL_DSN TEST_MYSQL_SCHEMA_DSN
```

完整权限判据与既有结果见 [risk-authz.md](risk-authz.md)，并发见 [risk-concurrency.md](risk-concurrency.md)，数据库见 [risk-transaction.md](risk-transaction.md)。以上命令保留为完整复跑指南；19 张抽样帧只能确认 `make check`、Go 测试、E2E、load-smoke 的展示，不能确认 `make check-security`、race、`check-db`、定向权限或 MCP 命令都实际出现。本次核验未重新执行命令，真实结果以成片与归档日志为准。复跑时终端应显示命令、退出码和必要摘要，完整原始输出另存脱敏日志；任何实测失败都如实保留。

## 成片抽样时间线（≤ 3:00）

以下为 19 张抽样帧可确认的画面，不是逐帧观看记录。

| 时间 | 抽样帧画面 |
|---|---|
| 0:00–0:10 | CampusClaw 标题、三位成员分工与模块总览。 |
| 0:10–0:50 | 门禁、Go 测试、E2E、load-smoke 终端输出。 |
| 0:50–1:30 | 登录与教师内容生产。 |
| 1:30–2:00 | 学生学习、复习与练习。 |
| 2:00–2:20 | 学习诊断。 |
| 2:20–2:40 | 教师工作台、批改与诊断。 |
| 2:40–2:50 | 未纳入已确认时间线，不作功能推断。 |
| 2:50–2:57.6 | 最终交付验收矩阵。 |

抽样帧未展示 `student_other` 跨班拒绝的实际操作，仅在最终矩阵中呈现“学生跨班访问返回 404”的结论，因此不等同于完整失败路径演示。最终帧显示 **PR #2 四项检查全部通过**，未展示 PR #3 红→绿实验，也没有“没有人工 Approve”的说明；PR #3 红→绿证据见 [quality-gate.md](quality-gate.md)。

最终帧“全量测试与 71.3% 覆盖率”中的 71.3% 是录制时 `api/internal/content` 包覆盖率，不是总覆盖率。最新接入后归档结果为 API 总覆盖率 55.5%、MCP 总覆盖率 73.7%；`content` 70.4%、`tutoring` 68.1%、`evaluation` 72.6%、`mcp` 包 78.7%，见 [make-check-working-tree-20261208T150046Z.txt](automated/make-check-working-tree-20261208T150046Z.txt) 第 92–97 行。

演示账号及适用环境见 [README](../README.md)。预设数据要说明来源，不冒充现场生成；模型等待可快进，不伪造输出。分享地址、有效期和抽样核验结果已按本文与核验记录确认；核验限于元数据与 19 帧抽样，未逐帧观看，也未复跑视频中的命令。
