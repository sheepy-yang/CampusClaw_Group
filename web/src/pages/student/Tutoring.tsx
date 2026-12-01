import { useEffect, useState } from "react";
import { api, newIdempotencyKey } from "../../api";

type KnowledgePointState = {
  knowledgePoint: string;
  evidenceCount: number;
  successRate: number;
  masteryLevel: "weak" | "developing" | "solid" | "insufficient_data";
};

type LearningState = {
  windowDays: number;
  knowledgePoints: KnowledgePointState[];
};

type ReviewStep = {
  id: string;
  order: number;
  type: string;
  title: string;
  detail?: string;
  knowledgePoint: string;
  completed: boolean;
};

type ReviewPlan = {
  id: string;
  status: string;
  steps: ReviewStep[];
  createdAt: string;
};

const masteryLabels: Record<KnowledgePointState["masteryLevel"], string> = {
  weak: "薄弱",
  developing: "学习中",
  solid: "已掌握",
  insufficient_data: "证据不足",
};

const stepLabels: Record<string, string> = {
  read: "阅读",
  example: "例题",
  practice: "练习",
  self_test: "自测",
};

export function ReviewPathPage() {
  const [learningState, setLearningState] = useState<LearningState | null>(null);
  const [plan, setPlan] = useState<ReviewPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      api<LearningState>("/api/v1/learning/state"),
      api<{ plan: ReviewPlan | null }>("/api/v1/review-paths/latest"),
    ])
      .then(([state, latest]) => {
        if (!active) return;
        setLearningState(state);
        setPlan(latest.plan || null);
      })
      .catch((value) => {
        if (active) setError(value instanceof Error ? value.message : String(value));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function generate() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await api<{ skipped: boolean; reason?: string; plan?: ReviewPlan }>(
        "/api/v1/skills/review-path",
        { method: "POST", body: "{}" },
      );
      if (result.skipped || !result.plan) {
        // Keep an existing plan visible when the student has no new evidence.
        setNotice(plan
          ? "目前没有足够的新学习记录生成计划，已保留你现有的复习计划。"
          : result.reason || "目前没有足够的学习记录，暂时无法生成复习计划。");
      } else {
        setPlan(result.plan);
        setNotice("复习计划已生成。完成每一步后记得标记进度。");
      }
      const state = await api<LearningState>("/api/v1/learning/state");
      setLearningState(state);
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  async function completeStep(step: ReviewStep) {
    if (!plan) return;
    setBusy(true);
    setError("");
    try {
      const updated = await api<ReviewPlan>(
        `/api/v1/review-paths/${encodeURIComponent(plan.id)}/steps/${encodeURIComponent(step.id)}/complete`,
        { method: "POST", body: "{}" },
      );
      setPlan(updated);
      setNotice(`已完成：${step.title}`);
      const state = await api<LearningState>("/api/v1/learning/state");
      setLearningState(state);
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  const completedCount = plan?.steps.filter((step) => step.completed).length || 0;

  return (
    <section className="panel grid">
      <header className="page-head">
        <div>
          <h2>个性化复习路径</h2>
          <p className="muted">根据最近 14 天的学习记录和错题生成 3～5 步复习计划；自测不计入成绩。</p>
        </div>
        <button onClick={generate} disabled={busy || loading}>{busy ? "处理中…" : "生成复习计划"}</button>
      </header>

      {loading && <p className="empty-hint">正在读取学习状态…</p>}
      {error && <p className="notice err">{error}</p>}
      {notice && <p className="notice info">{notice}</p>}

      {learningState && (
        <section className="grid">
          <h3>近期知识点状态</h3>
          {learningState.knowledgePoints.length === 0 ? (
            <p className="empty-hint">暂时没有最近两周的有效学习记录。</p>
          ) : (
            <div className="grid two">
              {learningState.knowledgePoints.map((point) => (
                <article className="panel grid" key={point.knowledgePoint}>
                  <div className="row spread">
                    <b>{point.knowledgePoint}</b>
                    <span className="pill">{masteryLabels[point.masteryLevel]}</span>
                  </div>
                  <p className="muted">有效证据 {point.evidenceCount} 条 · {point.evidenceCount > 0 ? `正确率 ${Math.round(point.successRate * 100)}%` : "暂无有效答题证据"}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {plan && (
        <section className="grid">
          <div className="row spread">
            <h3>我的复习计划</h3>
            <span className="pill">{completedCount} / {plan.steps.length} 已完成</span>
          </div>
          <div className="progress-track" aria-label="复习完成进度">
            <div className="progress-value" style={{ width: `${plan.steps.length ? completedCount / plan.steps.length * 100 : 0}%` }} />
          </div>
          {plan.steps.map((step) => (
            <article className="panel grid" key={step.id}>
              <div className="row spread">
                <b>{step.order}. {step.title}</b>
                <span className="pill">{stepLabels[step.type] || step.type}</span>
              </div>
              {step.detail && <p>{step.detail}</p>}
              <p className="muted">知识点：{step.knowledgePoint}</p>
              <div className="row">
                {step.completed ? (
                  <span className="notice ok">已完成</span>
                ) : (
                  <button className="secondary" onClick={() => completeStep(step)} disabled={busy}>标记为已完成</button>
                )}
              </div>
            </article>
          ))}
        </section>
      )}
    </section>
  );
}

type PublicQuestion = {
  id: string;
  knowledgePoint: string;
  difficulty: string;
  stem: string;
};

type PracticeReport = {
  questionCount: number;
  correctCount: number;
  masteryEvidence?: string[] | null;
  countsTowardGrade: boolean;
  finalKnowledgePoint: string;
};

type PracticeSession = {
  id: string;
  knowledgePoint: string;
  questionCount: number;
  correctCount: number;
  difficulty: string;
  question?: PublicQuestion | null;
  finished?: boolean;
  finishReason?: string;
  masteryEvidence?: string[];
};

const PRACTICE_SESSION_KEY = "campusclaw_adaptive_practice_session";
const TUTOR_SESSION_KEY = "campusclaw_socratic_tutor_session";

type PracticeResult = {
  outcome: string;
  transition: string;
  finished: boolean;
  finishReason?: string;
  question?: PublicQuestion;
  summary?: PracticeReport;
};

const outcomeLabels: Record<string, string> = {
  correct: "回答正确",
  calculation_error: "计算错误",
  conceptual_error: "概念理解有误",
};

const transitionLabels: Record<string, string> = {
  level_up: "连续答对两题，提升到更高难度。",
  prerequisite: "检测到概念错误，回到前置知识点。",
  fallback_easy: "没有可用的前置题，先回到当前知识点的基础难度。",
  fallback_available_difficulty: "当前知识点没有已验证的基础题，已选择题库中最接近的可用难度。",
  same_level_variation: "保持当前难度，继续练习变式题。",
  mastered: "已达到掌握条件，闯关结束。",
  question_limit: "已达到题量上限，闯关结束。",
  quit: "已按你的选择结束练习。",
};

export function AdaptivePracticePage() {
  const [knowledgePoint, setKnowledgePoint] = useState("高斯消元");
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [answer, setAnswer] = useState("");
  const [submissionId, setSubmissionId] = useState("");
  const [quitSubmissionId, setQuitSubmissionId] = useState("");
  const [hint, setHint] = useState("");
  const [feedback, setFeedback] = useState("");
  const [report, setReport] = useState<PracticeReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedSessionId = sessionStorage.getItem(PRACTICE_SESSION_KEY);
    if (!savedSessionId) return;
    let active = true;
    setBusy(true);
    api<PracticeSession>(`/api/v1/practice/sessions/${encodeURIComponent(savedSessionId)}`)
      .then((restored) => {
        if (!active) return;
        if (restored.finished || !restored.question) {
          setReport({
            questionCount: restored.questionCount,
            correctCount: restored.correctCount,
            masteryEvidence: restored.masteryEvidence || [],
            countsTowardGrade: false,
            finalKnowledgePoint: restored.knowledgePoint,
          });
          sessionStorage.removeItem(PRACTICE_SESSION_KEY);
          return;
        }
        setSession(restored);
        setKnowledgePoint(restored.knowledgePoint || "高斯消元");
        setFeedback("已恢复上次未完成的练习，可以继续作答。");
      })
      .catch(() => {
        if (!active) return;
        sessionStorage.removeItem(PRACTICE_SESSION_KEY);
        setFeedback("上次练习已无法恢复，请重新开始。");
      })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  async function start() {
    setBusy(true);
    setError("");
    setFeedback("");
    setHint("");
    setReport(null);
    setSubmissionId("");
    setQuitSubmissionId("");
    try {
      const result = await api<PracticeSession>("/api/v1/skills/adaptive-practice/start", {
        method: "POST",
        body: JSON.stringify({ knowledgePoint: knowledgePoint.trim() }),
      });
      setSession(result);
      sessionStorage.setItem(PRACTICE_SESSION_KEY, result.id);
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!session || !answer.trim()) return;
    setBusy(true);
    setError("");
    try {
      const idempotencyKey = submissionId || newIdempotencyKey("practice");
      if (!submissionId) setSubmissionId(idempotencyKey);
      const result = await api<PracticeResult>("/api/v1/skills/adaptive-practice/submit", {
        method: "POST",
        body: JSON.stringify({
          sessionId: session.id,
          submissionId: idempotencyKey,
          answerText: answer.trim(),
        }),
      });
      setFeedback(`${outcomeLabels[result.outcome] || result.outcome}。${transitionLabels[result.transition] || result.transition}`);
      setAnswer("");
      setSubmissionId("");
      setHint("");
      if (result.finished) {
        setReport(result.summary || null);
        setSession(null);
        sessionStorage.removeItem(PRACTICE_SESSION_KEY);
      } else if (result.question) {
        setSession({ ...session, question: result.question, questionCount: session.questionCount + 1, difficulty: result.question.difficulty });
      } else {
        throw new Error("服务端没有返回下一道题或结束报告");
      }
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  async function requestHint() {
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ hint: string; hintsUsed: number }>("/api/v1/skills/adaptive-practice/hint", {
        method: "POST", body: JSON.stringify({ sessionId: session.id }),
      });
      setHint(`${result.hint}（已使用 ${result.hintsUsed} 次提示）`);
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  async function quit() {
    if (!session) return;
    setBusy(true);
    setError("");
    try {
      const idempotencyKey = quitSubmissionId || newIdempotencyKey("practice-quit");
      if (!quitSubmissionId) setQuitSubmissionId(idempotencyKey);
      const result = await api<PracticeResult>("/api/v1/skills/adaptive-practice/quit", {
        method: "POST",
        body: JSON.stringify({ sessionId: session.id, submissionId: idempotencyKey }),
      });
      setReport(result.summary || null);
      setSession(null);
      sessionStorage.removeItem(PRACTICE_SESSION_KEY);
      setAnswer("");
      setQuitSubmissionId("");
      setFeedback("练习已结束，进度已保存。");
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel grid">
      <div>
        <h2>自适应练习闯关</h2>
        <p className="muted">从中等难度开始，根据答题结果调整难度；概念错误会回退前置知识，最多 10 题，不计正式成绩。</p>
      </div>
      {!session && (
        <div className="row wrap">
          <label className="muted">练习知识点
            <input value={knowledgePoint} onChange={(event) => setKnowledgePoint(event.target.value)} placeholder="例如：高斯消元" />
          </label>
          <button onClick={start} disabled={busy || !knowledgePoint.trim()}>{busy ? "准备中…" : "开始练习"}</button>
        </div>
      )}
      {error && <p className="notice err">{error}</p>}
      {feedback && <p className="notice info">{feedback}</p>}
      {session && (
        <article className="panel grid">
          <div className="row spread">
            <b>第 {session.questionCount + 1} 题</b>
            <span className="pill">{session.question?.difficulty === "easy" ? "简单" : session.question?.difficulty === "hard" ? "困难" : "中等"}</span>
          </div>
          <p className="muted">知识点：{session.question?.knowledgePoint}</p>
          <h3>{session.question?.stem}</h3>
          <textarea rows={3} value={answer} onChange={(event) => setAnswer(event.target.value)} disabled={Boolean(submissionId)} placeholder="写下你的答案…" />
          {hint && <p className="notice info">{hint}</p>}
          <div className="row wrap">
            <button onClick={submit} disabled={busy || !answer.trim()}>{submissionId ? "重试同一提交" : "提交答案"}</button>
            <button className="secondary" onClick={requestHint} disabled={busy || Boolean(submissionId)}>查看提示</button>
            <button className="danger" onClick={quit} disabled={busy || Boolean(submissionId)}>结束练习</button>
          </div>
        </article>
      )}
      {report && (
        <article className="panel grid">
          <h3>本次闯关总结</h3>
          <p>共完成 {report.questionCount} 题，答对 {report.correctCount} 题。</p>
          <p className="muted">最终知识点：{report.finalKnowledgePoint}</p>
          {Boolean(report.masteryEvidence?.length) && (
            <div>
              <b>掌握证据</b>
              <ul>{report.masteryEvidence?.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
            </div>
          )}
          <span className="notice ok">本次练习不计入正式成绩。</span>
          <button className="secondary" onClick={() => { setReport(null); setFeedback(""); }}>再练一次</button>
        </article>
      )}
    </section>
  );
}

type TutorTurn = {
  round: number;
  reply: string;
  hit: boolean;
  prompt?: string;
};

type TutorSession = {
  id: string;
  questionId: string;
  questionStem: string;
  demo: boolean;
  round: number;
  hitStreak: number;
  maxRounds: number;
  answerReleased: boolean;
  releaseReason?: string;
  fullSolution?: string;
  prompt?: string;
  history?: TutorTurn[] | null;
};

const releaseLabels: Record<string, string> = {
  two_consecutive_hits: "连续两轮命中关键概念",
  max_rounds: "达到最大追问轮次",
  student_requested: "学生主动要求完整讲解",
};

export function SocraticTutorPage() {
  const [session, setSession] = useState<TutorSession | null>(null);
  const [initialPrompt, setInitialPrompt] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const raw = sessionStorage.getItem(TUTOR_SESSION_KEY);
    if (!raw) return;
    let saved: { id?: string; initialPrompt?: string };
    try {
      saved = JSON.parse(raw) as { id?: string; initialPrompt?: string };
    } catch {
      sessionStorage.removeItem(TUTOR_SESSION_KEY);
      return;
    }
    if (!saved.id) {
      sessionStorage.removeItem(TUTOR_SESSION_KEY);
      return;
    }
    let active = true;
    setBusy(true);
    api<TutorSession>(`/api/v1/tutoring/sessions/${encodeURIComponent(saved.id)}`)
      .then((restored) => {
        if (!active) return;
        setSession(restored);
        setInitialPrompt(saved.initialPrompt || restored.prompt || "先读一读题目，告诉我你认为最关键的条件是什么？");
      })
      .catch(() => {
        if (!active) return;
        sessionStorage.removeItem(TUTOR_SESSION_KEY);
        setError("上次辅导会话已无法恢复，请重新开始。");
      })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  async function start() {
    setBusy(true);
    setError("");
    setSession(null);
    sessionStorage.removeItem(TUTOR_SESSION_KEY);
    try {
      const result = await api<TutorSession>("/api/v1/skills/socratic-tutor/start", {
        method: "POST", body: JSON.stringify({ questionId: "" }),
      });
      setSession(result);
      const prompt = result.prompt || "先读一读题目，告诉我你认为最关键的条件是什么？";
      setInitialPrompt(prompt);
      sessionStorage.setItem(TUTOR_SESSION_KEY, JSON.stringify({ id: result.id, initialPrompt: prompt }));
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  async function sendReply(text = reply) {
    if (!session || !text.trim() || session.answerReleased) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<TutorSession>("/api/v1/skills/socratic-tutor", {
        method: "POST",
        body: JSON.stringify({ sessionId: session.id, reply: text.trim() }),
      });
      setSession(result);
      setReply("");
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel grid">
      <div>
        <h2>追问式辅导</h2>
        <p className="muted">导师通过追问引导你思考；连续两轮命中、达到 5 轮上限或主动要求讲解时，后端才释放完整解析。</p>
      </div>
      {!session && <button onClick={start} disabled={busy}>{busy ? "正在准备…" : "开始辅导"}</button>}
      {error && <p className="notice err">{error}</p>}
      {session && (
        <>
          <article className="panel grid">
            <div className="row spread">
              <b>当前题目</b>
              {session.demo && <span className="pill">演示题</span>}
            </div>
            <p>{session.questionStem}</p>
            <p className="muted">追问轮次：{session.round} / {session.maxRounds} · 连续命中：{session.hitStreak}</p>
          </article>
          <div className="chat-log">
            <article className="chat-message assistant"><b>AI 导师</b><p>{initialPrompt}</p></article>
            {(session.history || []).map((turn) => (
              <div key={turn.round}>
                <article className="chat-message user"><b>我</b><p>{turn.reply}</p></article>
                {turn.prompt && <article className="chat-message assistant"><b>AI 导师</b><p>{turn.prompt}</p></article>}
              </div>
            ))}
          </div>
          {session.answerReleased ? (
            <article className="panel grid">
              <span className="notice ok">已释放完整解析：{releaseLabels[session.releaseReason || ""] || session.releaseReason}</span>
              <h3>完整解析</h3>
              <p>{session.fullSolution}</p>
              <button className="secondary" onClick={() => { setSession(null); setInitialPrompt(""); sessionStorage.removeItem(TUTOR_SESSION_KEY); }}>结束本次辅导</button>
            </article>
          ) : (
            <div className="grid">
              <textarea rows={3} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="写下你的思考…" />
              <div className="row wrap">
                <button onClick={() => sendReply()} disabled={busy || !reply.trim()}>提交回答</button>
                <button className="secondary" onClick={() => sendReply("请直接讲解完整解析")} disabled={busy}>我想看完整解析</button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}

type ActiveInteraction = {
  id: string;
  prompt: string;
  status: string;
};

export function ClassroomAnswerPage() {
  const [interaction, setInteraction] = useState<ActiveInteraction | null>(null);
  const [text, setText] = useState("");
  const [count, setCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    setError("");
    try {
      const result = await api<{ interaction: ActiveInteraction | null }>("/api/v1/classroom/interactions/active");
      setInteraction(result.interaction || null);
      setCount(null);
      setNotice("");
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  async function submit() {
    if (!interaction || !text.trim()) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ count: number }>("/api/v1/skills/classroom-cluster/answer", {
        method: "POST",
        body: JSON.stringify({ sessionId: interaction.id, text: text.trim() }),
      });
      setCount(result.count);
      setNotice("回答已提交。教师关闭互动后，系统会对不少于 5 份有效回答进行匿名归纳。");
      setText("");
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel grid">
      <div className="row spread">
        <div>
          <h2>课堂互动</h2>
          <p className="muted">提交你的简短回答，教师关闭互动后将查看匿名聚类结果；聚类不作为成绩。</p>
        </div>
        <button className="secondary" onClick={refresh} disabled={loading || busy}>刷新课堂问题</button>
      </div>
      {loading && <p className="empty-hint">正在查找课堂问题…</p>}
      {error && <p className="notice err">{error}</p>}
      {!loading && !interaction && <p className="empty-hint">教师尚未发起课堂互动，请稍后刷新。</p>}
      {interaction && (
        <article className="panel grid">
          <span className="pill">课堂问题</span>
          <h3>{interaction.prompt}</h3>
          <textarea rows={4} value={text} onChange={(event) => setText(event.target.value)} placeholder="写下你的理解和理由…" />
          <button onClick={submit} disabled={busy || !text.trim()}>{busy ? "提交中…" : "提交回答"}</button>
          {count !== null && <p className="muted">当前有效回答人数：{count}</p>}
          {notice && <p className="notice ok">{notice}</p>}
        </article>
      )}
    </section>
  );
}
