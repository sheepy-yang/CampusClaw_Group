# 第 11 课三分钟演示录屏指南（待录制）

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

## 录屏先执行的真实验证命令

与 [report.md](../report.md) 第 4、5 节范围一致。`make check` 已包含 OpenSpec strict、OpenAPI、Go 测试/vet、前端构建/审计、Compose、格式和覆盖率；`make check-security` 另含密钥与依赖安全审计。专项并发和权限命令有独立判据，不能用 `make check` 的普通 Go 测试冒充 race 或定向权限检查。`make smoke`、`make e2e`、`make load-smoke` 针对已启动服务。以下命令均须真实运行并显示结果，长等待可标注快进；失败不能剪成通过。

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

完整权限判据与既有结果见 [risk-authz.md](risk-authz.md)，并发见 [risk-concurrency.md](risk-concurrency.md)，数据库见 [risk-transaction.md](risk-transaction.md)。此处是待录制命令，**不声称已为本次视频重新执行**。终端显示命令、退出码和必要摘要；完整原始输出另存脱敏日志。任何实测失败都如实保留。

## 成片镜头（≤ 3:00）

| 时间 | 画面与解说 |
|---|---|
| 0:00–0:10 | 介绍 CampusClaw：高校师生的有证据、可审核教学流程。 |
| 0:10–0:45 | 先显示上述验证命令的真实执行及退出结果；等待段标“快进”，原始连续录屏留存。此时尚未登录。 |
| 0:45–1:30 | 用本地演示教师 `teacher` 登录。选讲义，展示有来源引用的备课/命题或预习单，经教师确认发布，再看基于确认教案的虚拟课堂。刘恺骐模块。 |
| 1:30–2:05 | 教师查看演示作业的批改步骤与复核，切到匿名班级讲评、学习诊断和作答回放证据。杨瑾文模块。 |
| 2:05–2:40 | 退出教师，以 `student` 登录；看已发布内容、复习路径、一次自适应练习和追问的答案释放。必要时切回教师看匿名课堂聚类。刘沛鑫模块。 |
| 2:40–3:00 | 用跨班演示账号 `student_other` 展示真实拒绝响应；收尾显示 [PR 先红后绿](quality-gate.md)及合并提交，同时说明没有人工 Approve 或历史保护规则拦截证据。 |

演示账号及适用环境见 [README](../README.md)。预设数据要说明来源，不冒充现场生成；模型等待可快进，不伪造输出。录制后由成员填写视频下载地址并核对画面中的实际结果。
