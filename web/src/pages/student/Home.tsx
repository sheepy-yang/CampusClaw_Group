import { Link, Route, Routes, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { api, classApiPath, newIdempotencyKey, uploadAttachment } from "../../api";
import { SkillPanel } from "../../components/SkillPanel";
import { MCPToolsPage } from "../../components/MCPTools";
import { ReplayTimelineView, type Timeline } from "../../components/ReplayTimeline";
import { AssistantPage, AssignmentsPage } from "./Learning";
import { AdaptivePracticePage, ClassroomAnswerPage, ReviewPathPage, SocraticTutorPage } from "./Tutoring";
import { FeedbackPage } from "./Feedback";

function Preview() {
  return (
    <SkillPanel
      title="预习单"
      description="仅查看教师确认并发布的预习内容。"
      actionLabel="查看已发布预习单"
      onRun={() => api(classApiPath("/contents?skill=preview_sheet"))}
    />
  );
}

type MultimodalSubmission = {
  id: string;
  status: string;
  transcription?: string;
  score?: number;
  maxScore?: number;
  needsReview?: boolean;
};

function MultimodalAssignment() {
  const [assignments, setAssignments] = useState<Array<{ id: string; title: string }>>([]);
  const [assignmentId, setAssignmentId] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [submission, setSubmission] = useState<MultimodalSubmission | null>(null);
  const [transcription, setTranscription] = useState("");
  useEffect(() => {
    api<Array<{ id: string; title: string }>>(classApiPath("/assignments"))
      .then((items) => {
        setAssignments(items);
        if (items[0]) setAssignmentId(items[0].id);
      })
      .catch(() => undefined);
  }, []);
  return (
    <div className="grid">
      <SkillPanel
        title="主观题文本 / 手写图片提交"
        description="图片先真实上传到对象存储；异步转写完成后必须由你确认，才会进入建议评分。"
        actionLabel="提交并等待转写"
        onRun={async () => {
          const attachment = file ? await uploadAttachment(file) : null;
          const accepted = await api<{ submissionId: string }>("/api/v1/skills/multimodal-grade", {
            method: "POST",
            headers: { "Idempotency-Key": newIdempotencyKey("multimodal-grade") },
            body: JSON.stringify({
              assignmentId,
              answerText: answerText.trim(),
              imageDigest: attachment?.digest || "",
            }),
          });
          let current: MultimodalSubmission | null = null;
          for (let attempt = 0; attempt < 40; attempt += 1) {
            await new Promise((resolve) => window.setTimeout(resolve, 250));
            current = await api<MultimodalSubmission>(`/api/v1/skills/multimodal-grade/${accepted.submissionId}`);
            if (!["queued", "ocr_processing"].includes(current.status)) break;
          }
          if (!current) throw new Error("无法读取提交状态");
          setSubmission(current);
          setTranscription(current.transcription || "");
          return current;
        }}
      >
        <label className="muted">作业编号
          <select value={assignmentId} onChange={(event) => setAssignmentId(event.target.value)}>
            {assignments.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.title}</option>)}
          </select>
        </label>
        <label className="muted">文本作答（与图片二选一）
          <textarea rows={4} value={answerText} onChange={(event) => setAnswerText(event.target.value)} disabled={Boolean(file)} />
        </label>
        <label className="muted">手写图片（JPEG / PNG / WebP，最大 10 MiB）
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] || null)} />
        </label>
      </SkillPanel>
      {submission?.status === "awaiting_transcription_confirm" && (
        <section className="panel grid">
          <h2>确认图片转写</h2>
          <textarea rows={6} value={transcription} onChange={(event) => setTranscription(event.target.value)} />
          <button onClick={async () => {
            const result = await api<{ submission: MultimodalSubmission }>("/api/v1/skills/multimodal-grade/confirm-transcription", {
              method: "POST",
              body: JSON.stringify({ submissionId: submission.id, text: transcription }),
            });
            setSubmission(result.submission);
          }}>确认转写并开始评分</button>
        </section>
      )}
      {submission && submission.status !== "awaiting_transcription_confirm" && (
        <section className="notice info">
          状态：{submission.status}；得分：{submission.score ?? "待教师确认"} / {submission.maxScore ?? 10}
          {submission.status === "failed_submission_kept" && (
            <button className="secondary" onClick={async () => {
              await api(`/api/v1/skills/multimodal-grade/${submission.id}/retry`, { method: "POST" });
              setSubmission({ ...submission, status: "queued" });
            }}>重试转写</button>
          )}
          <div className="row" style={{ marginTop: 8 }}>
            <Link to={`/student/attempt/${submission.id}`}>查看作答回放</Link>
          </div>
        </section>
      )}
    </div>
  );
}

function AttemptReplay() {
  const { attemptId } = useParams();
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!attemptId) return;
    api<Timeline>(`/api/v1/skills/answer-replay/${attemptId}/timeline`)
      .then(setTimeline)
      .catch((e) => setErr(e instanceof Error ? e.message : String(e)));
  }, [attemptId]);
  return (
    <div className="grid">
      <section className="panel grid">
        <div className="row spread">
          <h2>作答回放 · <span className="mono">{attemptId}</span></h2>
          <Link className="btn secondary" to="/student/attempt">返回作答与回看</Link>
        </div>
        <p className="muted">只读回看本人已保存的版本；快照写入仍在「作答与回看」完成。</p>
        {err && <p className="notice err">attempt 不存在或不属于当前学生：{err}</p>}
        {!timeline && !err && <p className="empty-hint">加载时间线中…</p>}
        {timeline && <ReplayTimelineView timeline={timeline} />}
      </section>
    </div>
  );
}

function Attempt() {
  const [attemptId, setAttemptId] = useState("");
  const [content, setContent] = useState("");
  const [cites, setCites] = useState("讲义§2, 讲义§3");
  const [aiNote, setAiNote] = useState("未使用生成式 AI 解题");
  return (
    <div className="grid">
      <SkillPanel
        title="作答与版本回看"
        description="只接受 manual / interval 快照；逐键采集会被服务端拒绝。把 attemptId 发给教师做原创性复核。"
        actionLabel="主动保存版本"
        onRun={async () => {
          const res = await api<{ attemptId: string; version: number }>("/api/v1/skills/answer-replay/snapshot", {
            method: "POST",
            body: JSON.stringify({ attemptId: attemptId || undefined, content, trigger: "manual" }),
          });
          setAttemptId(res.attemptId);
          return res;
        }}
      >
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} placeholder="输入作答内容…" />
      </SkillPanel>
      {attemptId && (
        <>
          <section className="panel row spread">
            <span className="muted">当前 attempt：<span className="mono">{attemptId}</span></span>
            <Link className="btn secondary" to={`/student/attempt/${attemptId}`}>查看作答回放</Link>
          </section>
          <SkillPanel
            title="模拟定时快照"
            description={`attempt: ${attemptId}`}
            actionLabel="保存 interval 版本"
            onRun={() =>
              api("/api/v1/skills/answer-replay/snapshot", {
                method: "POST",
                body: JSON.stringify({ attemptId, content, trigger: "interval" }),
              })
            }
          />
          <SkillPanel
            title="补充引用与 AI 使用说明"
            description="提交前声明资料来源与工具使用情况。"
            actionLabel="保存声明"
            onRun={() =>
              api("/api/v1/skills/answer-replay/meta", {
                method: "POST",
                body: JSON.stringify({
                  attemptId,
                  citations: cites.split(",").map((s) => s.trim()).filter(Boolean),
                  aiUsageNote: aiNote,
                }),
              })
            }
          >
            <input value={cites} onChange={(e) => setCites(e.target.value)} placeholder="引用，逗号分隔" />
            <input value={aiNote} onChange={(e) => setAiNote(e.target.value)} placeholder="AI 使用说明" />
          </SkillPanel>
          <SkillPanel
            title="回放时间线"
            description={`attempt: ${attemptId}`}
            actionLabel="查看"
            onRun={() => api(`/api/v1/skills/answer-replay/${attemptId}/timeline`)}
          />
          <SkillPanel
            title="尝试逐键采集（应失败）"
            description="验证隐私策略：keydown 触发必须被拒绝。"
            actionLabel="发送 keydown"
            onRun={async () => {
              try {
                await api("/api/v1/skills/answer-replay/snapshot", {
                  method: "POST",
                  body: JSON.stringify({ attemptId, content, trigger: "keydown" }),
                });
                throw new Error("服务端不应接受 keydown 快照");
              } catch (error) {
                if (error instanceof Error && error.message.includes("不应接受")) throw error;
                return { rejected: true, message: error instanceof Error ? error.message : String(error) };
              }
            }}
          />
        </>
      )}
    </div>
  );
}

const studentLinks = [
  ["assignments", "已发布作业"],
  ["multimodal", "主观题图片提交"],
  ["assistant", "班级学习助手"],
  ["preview", "预习单"],
  ["review-path", "复习路径"],
  ["adaptive", "自适应闯关"],
  ["tutor", "追问式辅导"],
  ["classroom", "课堂互动"],
  ["mcp", "MCP 学习工具"],
  ["feedback", "反馈与诊断"],
  ["attempt", "作答与回看"],
] as const;

export function StudentHome() {
  return (
    <div className="workspace">
      <aside>
        <h1 className="workspace-title">学生学习台</h1>
        <p className="workspace-sub">练习 · 辅导 · 过程回看</p>
        <nav className="workspace-nav">
          {studentLinks.map(([to, label]) => (
            <Link key={to} to={`/student/${to}`}>{label}</Link>
          ))}
        </nav>
      </aside>
      <div className="workspace-main">
        <Routes>
          <Route path="assignments" element={<AssignmentsPage />} />
          <Route path="multimodal" element={<MultimodalAssignment />} />
          <Route path="assistant" element={<AssistantPage />} />
          <Route path="preview" element={<Preview />} />
          <Route path="review-path" element={<ReviewPathPage />} />
          <Route path="adaptive" element={<AdaptivePracticePage />} />
          <Route path="tutor" element={<SocraticTutorPage />} />
          <Route path="classroom" element={<ClassroomAnswerPage />} />
          <Route path="mcp" element={<MCPToolsPage />} />
          <Route path="feedback" element={<FeedbackPage />} />
          <Route path="attempt" element={<Attempt />} />
          <Route path="attempt/:attemptId" element={<AttemptReplay />} />
          <Route path="*" element={<p className="empty-hint">从左侧选择一项学习活动。</p>} />
        </Routes>
      </div>
    </div>
  );
}
