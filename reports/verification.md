# Technical verification and twelve-capability map — 2026-12-04
> **Final 2026-12-05 update:** The real-model teacher delivery limitation recorded below was resolved and durable persistence verified. See [final targeted recheck](automated/final-recheck-2026-12-05.md). Earlier failures remain historical evidence.

Local `make check` exited 0 (strict validation for all nineteen changes listed in Makefile, OpenAPI, Go tests and vet, frontend build/audit, Compose config, format and coverage gates). `make check-security` exited 0 after retrying a Go metadata timeout through the temporary local proxy. The real `.env` Compose deployment, `make smoke`, and `make load-smoke` exited 0. Real-model-stack E2E first passed 5/5, later failed 4/5 with intermittent `MODEL_OUTPUT_INVALID` on student review path, then passed 5/5 after a bounded retry repair and API rebuild. The independent offline Compose E2E passed 5/5 on its final run. A 30-second k6 search scenario passed after a separate vector collection fix. Remote CI and non-author review are **NOT RUN**.

The real deployment's Yang evaluation frontend I/O script was also rerun after a serializable-evidence fix: 24 of 24 HTTP cases passed, including grading, class review, diagnosis and answer replay paths. Login evidence was redacted. See `docs/yang-evaluation/frontend-io-results.jsonl` and the security baseline record.

Final real-model teacher recheck on 2026-12-05: lesson `content-162242-8` confirmed; preview `content-162252-13` and exercise `content-162305-19` published and student-readable; virtual simulation `simulation-162340-30` confirmed. All four persisted across API/Worker restart. The exercise first failed `ANSWER_NOT_GROUNDED` and passed only after a normal demo-teacher correction tied to the immutable citation. Earlier blocked outcomes remain in the historical record. See `reports/automated/final-recheck-2026-12-05.md`.

The map below records observed implementation, specification and test locations. A package test pass confirms its existing assertions; five browser workflows do not constitute a separate browser demonstration of every row.

| Owner / capability | Frontend and API/business code | OpenSpec capability | Executed test evidence | Status / limit |
|---|---|---|---|---|
| 刘恺骐 / 智能命题 | `web/src/pages/teacher/Home.tsx`; `api/internal/content/service.go`, `handler.go`, `api/internal/agent/content_production.go` | `2026-11-06-content-production-classroom`; `2026-12-04-seed-material-integrity` | content service/handler tests; offline and real gateway teacher POST | **PASS locally**: final real-model demo workflow and durable restart recheck; human pedagogical approval NOT RUN |
| 刘恺骐 / 智能备课 | `web/src/pages/teacher/Home.tsx`; `api/internal/content/service.go`, `api/internal/teaching/handlers.go` | same content-production and seed-integrity changes | content service/handler and pipeline tests; offline and real gateway teacher POST | **PASS locally**: confirmed real-model lesson and virtual task; durable after restart |
| 刘恺骐 / 智能预习单 | `web/src/pages/teacher/Home.tsx`; `api/internal/content/service.go`, `api/internal/teaching/handlers.go` | same content-production and seed-integrity changes | content tests and `TestStudentContentListOnlyReturnsPublishedPreviewSheets`; offline and real gateway teacher POST | **PASS locally**: final real-model demo workflow and durable restart recheck; human pedagogical approval NOT RUN |
| 刘恺骐 / 虚拟学生课堂演练 | `web/src/pages/teacher/Home.tsx`; `api/internal/teaching/pipeline.go`, `api/internal/agent/stubs.go` | same content-production change | `TestVirtualClassroomUsesConfirmedLessonDurableTaskAndIdempotency`; offline confirmed lesson and simulation task | **PASS locally**: confirmed real-model lesson and virtual task; durable after restart |
| 杨瑾文 / 多模态主观题批改 | `web/src/pages/teacher/Evaluation.tsx`; `api/internal/teaching/modules/evaluation/module.go`, `handlers.go` | `yang-evaluation-core` / `multimodal-grade` | `TestEvaluationHTTPMultimodalGradeHappyPathAndIsolation`; full evaluation tests; real model six-case summary | **PASS** tests; separate browser walkthrough **NOT RUN** |
| 杨瑾文 / 班级讲评 | `web/src/pages/teacher/Evaluation.tsx`; `api/internal/teaching/modules/evaluation/module.go`, `process.go` | `yang-evaluation-core` / `class-review` | `TestEvaluationHTTPClassReviewThresholdAnonymizeAndStudentForbidden`; full evaluation tests; real model summary | **PASS** tests; separate browser walkthrough **NOT RUN** |
| 杨瑾文 / 学习诊断 | `web/src/pages/teacher/Evaluation.tsx`; `api/internal/teaching/modules/evaluation/module.go` | `yang-evaluation-core` / `diagnosis` | `TestEvaluationHTTPDiagnosisEvidenceReleaseAndCrossClass`; full evaluation tests; real model summary | **PASS** tests; separate browser walkthrough **NOT RUN** |
| 杨瑾文 / 作答过程回放与原创性审查 | `web/src/pages/teacher/Evaluation.tsx`; `api/internal/teaching/modules/evaluation/module.go` | `yang-evaluation-core` / `answer-replay` | `TestEvaluationHTTPAnswerReplayPrivacyAndSimilarity`; full evaluation tests | **PASS** package tests; separate browser walkthrough **NOT RUN** |
| 刘沛鑫 / 个性化复习路径 | `web/src/pages/student/Tutoring.tsx`; `api/internal/tutoring/service.go`, `model.go`, `api/internal/gateway/llm.go` | `2026-11-05-learning-state-review-path` / `review-path`; `2026-12-04-review-path-offline-output` | focused gateway/tutoring/HTTP tests and full E2E | **PASS** package and browser paths after real defect repair |
| 刘沛鑫 / 追问式辅导 | `web/src/pages/student/Tutoring.tsx`; `api/internal/tutoring/socratic.go`, `service.go` | `2026-11-05-learning-state-review-path` / `socratic-tutor` | `TestSocraticTutorFixedEvals`, service and HTTP tests; tutoring E2E | **PASS** package and browser paths |
| 刘沛鑫 / 课堂回答聚类 | `web/src/pages/teacher/ClassroomCluster.tsx`; `api/internal/tutoring/classroom.go`, `service.go` | `2026-11-05-learning-state-review-path` / `classroom-interaction` | `TestClassroomClusterFixedEvals`, service/HTTP tests; tutoring E2E | **PASS** package and browser paths |
| 刘沛鑫 / 自适应练习闯关 | `web/src/pages/student/Tutoring.tsx`; `api/internal/tutoring/adaptive.go`, `service.go` | `2026-11-05-learning-state-review-path` / `adaptive-practice` | adaptive service/HTTP tests; tutoring E2E | **PASS** package and browser paths |

## Verified replay sequence from repository root

The following is for a POSIX shell such as Git Bash; `make check` already invokes `verify` and `env`, so a recording need not repeat them. On this Windows host the same make commands were executed through `& 'D:\git\Git\bin\bash.exe' -lc 'make check'`; this path is a local example, not a project requirement. In PowerShell, set `E2E_BASE_URL=http://127.0.0.1:18088` for the running default Compose stack. The isolated `make check-db` gate additionally requires two dedicated `_test` DSNs; see [final recheck](automated/final-recheck-2026-12-05.md) and [database record](automated/database-check-2026-12-04.md). The real-model demo script mutates demo records and should be run separately from ordinary CI.

```bash
make check  # includes env and verify
make check-security
docker compose config --quiet
make up
make smoke
make e2e
make load-smoke
```

`make check-db` requires isolated `TEST_MYSQL_DSN` and `TEST_MYSQL_SCHEMA_DSN`; the local run used a Go container on the independent Compose network and is documented in `reports/automated/database-check-2026-12-04.md`. The real model assessment requires explicit `CAMPUSCLAW_REAL_LLM_TEST=1` and is documented separately. These commands do not perform Git or GitHub operations.
