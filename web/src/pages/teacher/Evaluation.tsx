import { useEffect, useState } from "react";
import { api, classApiPath } from "../../api";
import { HBars, Histogram, OverviewPanel, Sparkline, StatCards, scoreBuckets, topFreq } from "../../components/EvalViz";

/* ---------- 共享工具 ---------- */

function errMsg(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}

async function pollUntil<T>(
  fetcher: () => Promise<T>,
  pred: (v: T) => boolean,
  { interval = 450, attempts = 16 } = {}
): Promise<T | undefined> {
  let last: T | undefined;
  for (let i = 0; i < attempts; i++) {
    try {
      last = await fetcher();
      if (pred(last)) return last;
    } catch {
      /* 瞬时错误继续轮询 */
    }
    await new Promise((r) => setTimeout(r, interval));
  }
  return last;
}

function Raw({ data }: { data: unknown }) {
  if (data == null) return null;
  return (
    <details className="raw">
      <summary>原始返回</summary>
      <pre className="json">{JSON.stringify(data, null, 2)}</pre>
    </details>
  );
}

function Notice({ tone = "info", children }: { tone?: string; children: React.ReactNode }) {
  if (!children) return null;
  return <p className={`notice ${tone}`}>{children}</p>;
}

function GuardChips({ items }: { items: string[] }) {
  return (
    <div className="row guard">
      {items.map((s) => (
        <span key={s} className="chip">{s}</span>
      ))}
    </div>
  );
}

function Bar({ value, max, tone = "accent" }: { value: number; max: number; tone?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round((value / (max || 1)) * 100)));
  return (
    <div className={`meter ${tone}`}>
      <div className="fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ============================================================
 * 多模态主观题批改
 * ========================================================== */

type Step = { index: number; text: string; ok?: boolean; verified?: boolean; comment?: string };
type HistoryEntry = { before: number | null; after: number; note?: string; teacherId?: string; at?: string };
type Sub = {
  id: string;
  studentId?: string;
  assignmentId?: string;
  status: string;
  answerText?: string;
  transcription?: string;
  transcriptionConfirmed?: boolean;
  steps?: Step[];
  score?: number | null;
  suggestedScore?: number | null;
  maxScore?: number;
  firstErrorStep?: string;
  errorCause?: string;
  confidence?: number;
  needsReview?: boolean;
  teacherNote?: string;
  scoreHistory?: HistoryEntry[];
  modelFailed?: boolean;
  imageDigest?: string;
  submittedAt?: string;
  snapshots?: { version: number }[];
};

const STATUS_META: Record<string, { label: string; tone: string; stage: number }> = {
  queued: { label: "排队中", tone: "info", stage: 0 },
  ocr_processing: { label: "转写中", tone: "info", stage: 1 },
  awaiting_transcription_confirm: { label: "待确认转写", tone: "todo", stage: 2 },
  grading: { label: "AI 评分中", tone: "info", stage: 3 },
  needs_teacher_review: { label: "待教师复核", tone: "todo", stage: 4 },
  graded_suggested: { label: "已给建议分", tone: "done", stage: 5 },
  teacher_final: { label: "教师定分", tone: "done", stage: 5 },
  graded: { label: "客观题已判定", tone: "done", stage: 5 },
  failed_submission_kept: { label: "模型失败（提交保留）", tone: "err", stage: 1 },
  drafting: { label: "草稿", tone: "info", stage: 0 },
};

const GRADE_PIPELINE = ["投递落库", "多模态转写", "学生确认转写", "步骤 / 首错 / 建议分", "教师复核", "定分"];

function StatusBadge({ status }: { status: string }) {
  const m = STATUS_META[status] || { label: status, tone: "info" };
  return <span className={`badge ${m.tone}`}>{m.label}</span>;
}

function Stepper({ stage, failed }: { stage: number; failed?: boolean }) {
  return (
    <ol className="stepper">
      {GRADE_PIPELINE.map((s, i) => (
        <li key={s} className={i < stage ? "done" : i === stage ? failed ? "failed" : "current" : ""}>
          <span className="dot" />
          <span className="lbl">{s}</span>
        </li>
      ))}
    </ol>
  );
}

export function GradePage() {
  const [list, setList] = useState<Sub[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [listErr, setListErr] = useState("");
  const [sub, setSub] = useState<Sub | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [finalScore, setFinalScore] = useState("");
  const [finalNote, setFinalNote] = useState("");
  const [raw, setRaw] = useState<unknown>(null);

  async function refreshList() {
    try {
      const data = await api<Sub[]>("/api/v1/skills/multimodal-grade");
      setList(data || []);
      setListErr("");
    } catch (e) {
      setListErr(errMsg(e));
    } finally {
      setLoaded(true);
    }
  }

  useEffect(() => {
    refreshList();
  }, []);

  async function select(id: string) {
    setErr("");
    const d = await api<Sub>(`/api/v1/skills/multimodal-grade/${id}`);
    setSub(d);
    setFinalScore("");
    setFinalNote("");
  }

  async function override() {
    if (!sub || finalScore === "") return;
    setBusy(true);
    setErr("");
    try {
      const res = await api<{ before: number | null; after: number; authoritative: string; scoreHistory: HistoryEntry[] }>(
        "/api/v1/skills/multimodal-grade/override",
        {
          method: "POST",
          body: JSON.stringify({ resultId: sub.id, score: Number(finalScore), note: finalNote || "教师复核后改分" }),
        }
      );
      setRaw(res.scoreHistory);
      const max = sub.maxScore || 10;
      setToast(`已定分：${res.before ?? "—"} → ${res.after} / ${max}，前后记录已保留，以教师为准。`);
      await select(sub.id);
      refreshList();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const stage = sub ? STATUS_META[sub.status]?.stage ?? 0 : -1;
  const failed = sub?.status === "failed_submission_kept";
  const max = sub?.maxScore || 10;
  const confidence = sub?.confidence ?? 0;

  const scored = list.filter((s) => s.score != null);
  const histMax = Math.max(10, ...list.map((s) => s.maxScore || 10));
  const mean = scored.length ? scored.reduce((a, s) => a + (s.score as number), 0) / scored.length : null;
  const reviewCount = list.filter((s) => s.needsReview || s.status === "needs_teacher_review").length;
  const failedCount = list.filter((s) => s.status === "failed_submission_kept").length;

  return (
    <div className="grid">
      <header className="page-head">
        <div>
          <h2>多模态主观题批改</h2>
          <p className="muted">异步转写 → 学生确认 → 步骤划分 / 首错定位 / 建议分；低置信度自动转入教师复核；改分保留前后记录。</p>
        </div>
        <GuardChips items={["模型失败不丢提交", "置信度 < 0.8 需复核", "改分留痕"]} />
      </header>

      <OverviewPanel title="本班批改概览">
        {!loaded ? (
          <p className="ov-empty">概览加载中…</p>
        ) : list.length === 0 ? (
          <p className="ov-empty">暂无已落库提交。学生提交后此处自动生成统计与分布。</p>
        ) : (
          <>
            <StatCards
              items={[
                { label: "提交总数", value: list.length, hint: `${new Set(list.map((s) => s.studentId || s.id)).size} 名学生` },
                { label: "已出分", value: scored.length, hint: `共 ${list.length} 份提交` },
                { label: "平均分", value: mean == null ? "—" : mean.toFixed(1), hint: `满分 ${histMax}` },
                {
                  label: "待复核",
                  value: reviewCount,
                  tone: reviewCount > 0 ? "warn" : "",
                  hint: failedCount > 0 ? `另有 ${failedCount} 份模型失败已保留` : "低置信度自动转入",
                },
              ]}
            />
            <div className="ov-grid">
              <div>
                <h4>得分分布</h4>
                <Histogram buckets={scoreBuckets(scored.map((s) => s.score as number), histMax)} />
              </div>
              <div>
                <h4>流水线状态</h4>
                <HBars items={topFreq(list.map((s) => STATUS_META[s.status]?.label || s.status))} />
              </div>
              <div>
                <h4>高频错因</h4>
                <HBars items={topFreq(list.map((s) => s.errorCause))} tone="warn" empty="暂无错因记录" />
              </div>
            </div>
          </>
        )}
        {listErr && <Notice tone="err">{listErr}</Notice>}
      </OverviewPanel>

      <div className="cols">
        <section className="panel grid">
          <div className="row spread">
            <h3>本班学生提交（{list.length}）</h3>
            <button className="secondary" onClick={() => refreshList()}>刷新列表</button>
          </div>
          {list.length === 0 && <p className="empty-hint">暂无学生提交。学生须在学习台上传文本或真实图片。</p>}
          <ul className="sub-list">
            {list.map((s) => (
              <li key={s.id}>
                <button
                  className={`sub-item secondary ${sub?.id === s.id ? "active" : ""}`}
                  onClick={() => select(s.id)}
                >
                  <span>
                    <b>{s.studentId || s.id}</b>
                    <em>{s.id}</em>
                  </span>
                  <span className="row">
                    <StatusBadge status={s.status} />
                    {s.score != null && <span className="pill">{s.score}/{s.maxScore || max}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {sub ? (
          <section className="panel grid">
            <div className="row spread">
              <h3>批改详情 <StatusBadge status={sub.status} /></h3>
              <span className="muted mono">{sub.id}</span>
            </div>
            <Stepper stage={stage} failed={failed} />
            {failed && <Notice tone="err">模型失败，但提交已保留（不删除），可重新投递批改。</Notice>}
            {toast && <Notice tone="ok">{toast}</Notice>}
            {err && <Notice tone="err">{err}</Notice>}

            <div className="stat-row">
              <div className="stat">
                <span className="muted">建议分</span>
                <b>{sub.suggestedScore ?? "—"}</b>
                <Bar value={sub.suggestedScore ?? 0} max={max} tone="muted" />
              </div>
              <div className="stat">
                <span className="muted">当前得分</span>
                <b>{sub.score ?? "—"} <small>/ {max}</small></b>
                <Bar value={sub.score ?? 0} max={max} tone={sub.status === "teacher_final" ? "good" : "accent"} />
              </div>
              <div className="stat">
                <span className="muted">置信度</span>
                <b>{Math.round(confidence * 100)}% {confidence < 0.8 && <span className="badge todo">偏低</span>}</b>
                <Bar value={confidence} max={1} tone={confidence < 0.8 ? "warn" : "good"} />
              </div>
            </div>

            {(sub.firstErrorStep || sub.errorCause) && (
              <div className="row">
                {sub.firstErrorStep && <span className="badge err">首错：{sub.firstErrorStep}</span>}
                {sub.errorCause && <span className="badge warn">错因：{sub.errorCause}</span>}
                {sub.needsReview && <span className="badge todo">待教师复核</span>}
              </div>
            )}

            <div>
              <h4>转写文本（{sub.transcriptionConfirmed ? "已确认" : "待确认"}）</h4>
              <textarea rows={4} value={sub.transcription || ""} readOnly />
              <div className="row">
                {!sub.transcriptionConfirmed && <span className="notice info">等待该学生本人确认转写，教师不能代替确认。</span>}
                {sub.imageDigest && <span className="muted mono">图片摘要 {sub.imageDigest}</span>}
              </div>
            </div>

            {sub.steps && sub.steps.length > 0 && (
              <div>
                <h4>步骤划分（{sub.steps.filter((s) => s.verified && s.ok).length}/{sub.steps.filter((s) => s.verified).length} 已核验正确）</h4>
                <div className="step-cards">
                  {sub.steps.map((st) => (
                    <div key={st.index} className={`step-card ${!st.verified ? "" : st.ok ? "ok" : "bad"} ${sub.firstErrorStep === `步骤${st.index}` ? "first" : ""}`}>
                      <span className="mark">{!st.verified ? "?" : st.ok ? "✓" : "✗"}</span>
                      <div>
                        <b>步骤 {st.index}</b>
                        <p>{st.text}</p>
                        {!st.verified && <span className="badge todo">待教师核验</span>}
                        {st.comment && <span className="muted">评语：{st.comment}</span>}
                      </div>
                      {sub.firstErrorStep === `步骤${st.index}` && <span className="badge err">首错</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="override">
              <h4>教师定分（覆盖 AI 建议，保留前后记录）</h4>
              <div className="row">
                <input
                  type="number"
                  style={{ width: 110 }}
                  min={0}
                  max={max}
                  step={0.5}
                  value={finalScore}
                  onChange={(e) => setFinalScore(e.target.value)}
                  placeholder={`0–${max}`}
                />
                <input
                  style={{ flex: 1, minWidth: 180 }}
                  value={finalNote}
                  onChange={(e) => setFinalNote(e.target.value)}
                  placeholder="改分说明（写入审计与历史）"
                />
                <button className="danger" onClick={override} disabled={busy || finalScore === ""}>定分</button>
              </div>
            </div>

            {sub.scoreHistory && sub.scoreHistory.length > 0 && (
              <div>
                <h4>改分历史</h4>
                <ol className="vlist">
                  {sub.scoreHistory.map((h, i) => (
                    <li key={i}>
                      <span className="mono">{h.before ?? "—"} → <b>{h.after}</b></span>
                      <span>{h.note}</span>
                      <span className="muted">{h.teacherId} · {h.at ? new Date(h.at).toLocaleTimeString() : ""}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {sub.teacherNote && !sub.scoreHistory?.length && <p className="muted">教师备注：{sub.teacherNote}</p>}
            <Raw data={raw} />
          </section>
        ) : (
          <section className="panel">
            <p className="empty-hint">从左侧选择一份学生提交查看详情。</p>
          </section>
        )}
      </div>
    </div>
  );
}

/* ============================================================
 * 班级讲评
 * ========================================================== */

type Content = {
  id: string;
  skill: string;
  status: string;
  payload: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
};

type ReviewData = {
  outline?: string[];
  examples?: string[];
  remedial?: string[];
  commonCauses?: string[];
  anonymous?: boolean;
  inputCount?: number;
  anonymousInputs?: string[];
  teacherOnly?: boolean;
  model?: string;
  generationMode?: string;
  fallbackReason?: string;
};

const CONTENT_STATUS: Record<string, { label: string; tone: string }> = {
  generating: { label: "生成中", tone: "info" },
  pending: { label: "待教师确认", tone: "todo" },
  confirmed: { label: "已确认", tone: "done" },
  published: { label: "已发布（冻结）", tone: "done" },
  rejected: { label: "已驳回", tone: "err" },
};

export function ReviewPage() {
  const [assignments, setAssignments] = useState<Array<{ id: string; title: string }>>([]);
  const [assignmentId, setAssignmentId] = useState("");
  const [result, setResult] = useState<Record<string, any> | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [subsLoaded, setSubsLoaded] = useState(false);
  const [history, setHistory] = useState<Content[]>([]);
  const [ovErr, setOvErr] = useState("");

  useEffect(() => {
    api<Array<{ id: string; title: string }>>(classApiPath("/assignments"))
      .then((items) => {
        setAssignments(items);
        if (items[0]) setAssignmentId(items[0].id);
      })
      .catch((error) => setErr(errMsg(error)));
    loadHistory();
  }, []);

  useEffect(() => {
    if (!assignmentId) return;
    setSubsLoaded(false);
    api<Sub[]>(`/api/v1/skills/multimodal-grade?assignmentId=${encodeURIComponent(assignmentId)}`)
      .then((items) => {
        setSubs(items || []);
        setOvErr("");
      })
      .catch((e) => setOvErr(errMsg(e)))
      .finally(() => setSubsLoaded(true));
  }, [assignmentId]);

  async function loadHistory() {
    try {
      setHistory((await api<Content[]>(classApiPath("/contents?skill=class_review"))) || []);
    } catch (e) {
      setOvErr(errMsg(e));
    }
  }

  async function loadContent(id: string) {
    setContent(await api<Content>(`/api/v1/contents/${id}`));
  }

  async function generate() {
    setBusy(true);
    setErr("");
    setResult(null);
    setContent(null);
    try {
      const res = await api<Record<string, any>>("/api/v1/skills/class-review", {
        method: "POST",
        body: JSON.stringify({ assignmentId }),
      });
      setResult(res);
      if (res.skipped) return;
      const done = await pollUntil<Content>(
        () => api<Content>(`/api/v1/contents/${res.contentId}`),
        (c) => Boolean(c.payload?.review) || Boolean(c.payload?.generationError),
        { attempts: 20 }
      );
      setContent(done ?? null);
      if (done?.payload?.generationError && !done.payload?.review) {
        setErr(`讲评生成失败：${String(done.payload.generationError)}`);
      }
      loadHistory();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function act(path: "confirm" | "publish" | "reject") {
    if (!content) return;
    setBusy(true);
    setErr("");
    try {
      await api(`/api/v1/contents/${content.id}/${path}`, { method: "POST", body: path === "reject" ? JSON.stringify({ reason: "教师驳回" }) : "{}" });
      await loadContent(content.id);
      loadHistory();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const review = (content?.payload?.review || null) as ReviewData | null;
  const skipped = result?.skipped === true;
  const statusMeta = content ? CONTENT_STATUS[content.status] || { label: content.status, tone: "info" } : null;
  const ovScored = subs.filter((s) => s.score != null);
  const ovMax = Math.max(10, ...subs.map((s) => s.maxScore || 10));
  const ovMean = ovScored.length ? ovScored.reduce((a, s) => a + (s.score as number), 0) / ovScored.length : null;

  return (
    <div className="grid">
      <header className="page-head">
        <div>
          <h2>班级讲评</h2>
          <p className="muted">有效提交 &lt; 5 人不调模型；送模前逐条匿名化；讲评结果仅教师可见，发布后学生才可见全班共性部分。</p>
        </div>
        <GuardChips items={["人数门槛 5", "送模前匿名化", "个人对比仅教师"]} />
      </header>

      <OverviewPanel title="讲评准备度概览" note="只读概览 · 生成仍需显式点击">
        {!subsLoaded ? (
          <p className="ov-empty">概览加载中…</p>
        ) : (
          <>
            <StatCards
              items={[
                {
                  label: "已落库提交",
                  value: subs.length,
                  tone: subs.length < 5 ? "warn" : "",
                  hint: "门槛 5 · 生成时服务端复核有效样本",
                },
                { label: "已出分", value: ovScored.length, hint: `满分 ${ovMax}` },
                { label: "平均分", value: ovMean == null ? "—" : ovMean.toFixed(1), hint: "仅统计已出分提交" },
                { label: "历史讲评", value: history.length, hint: history.length ? "点击条目可查看" : "尚未生成" },
              ]}
            />
            <div>
              <div className="row spread">
                <h4>样本门槛进度</h4>
                <span className="muted">
                  {Math.min(subs.length, 5)} / 5{subs.length < 5 ? ` · 还差 ${5 - subs.length} 份` : " · 已达门槛"}
                </span>
              </div>
              <Bar value={Math.min(subs.length, 5)} max={5} tone={subs.length >= 5 ? "good" : "warn"} />
            </div>
            <div className="ov-grid">
              <div>
                <h4>得分分布</h4>
                {ovScored.length ? (
                  <Histogram buckets={scoreBuckets(ovScored.map((s) => s.score as number), ovMax)} />
                ) : (
                  <p className="ov-empty">该作业暂无已出分提交</p>
                )}
              </div>
              <div>
                <h4>错因频次</h4>
                <HBars items={topFreq(subs.map((s) => s.errorCause))} tone="warn" empty="暂无错因记录" />
              </div>
              <div>
                <h4>历史讲评内容</h4>
                {history.length === 0 ? (
                  <p className="ov-empty">尚未生成过讲评</p>
                ) : (
                  <ul className="sub-list">
                    {history.map((c) => {
                      const m = CONTENT_STATUS[c.status] || { label: c.status, tone: "info" };
                      return (
                        <li key={c.id}>
                          <button className="sub-item secondary" onClick={() => loadContent(c.id)}>
                            <span>
                              <b>{c.createdAt ? new Date(c.createdAt).toLocaleString() : "讲评内容"}</b>
                              <em>{c.id}</em>
                            </span>
                            <span className={`badge ${m.tone}`}>{m.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
        {ovErr && <Notice tone="err">{ovErr}</Notice>}
      </OverviewPanel>

      <section className="panel grid">
        <label className="muted">作业
          <select value={assignmentId} onChange={(event) => setAssignmentId(event.target.value)}>
            {assignments.map((assignment) => <option key={assignment.id} value={assignment.id}>{assignment.title}</option>)}
          </select>
        </label>
        <div className="row">
          <button onClick={generate} disabled={busy || !assignmentId}>基于真实提交生成讲评</button>
          <span className="muted">错因只从该作业已落库提交读取，不接受手填样本。</span>
        </div>
        {err && <Notice tone="err">{err}</Notice>}
      </section>

      {skipped && result && (
        <section className="panel grid">
          <Notice tone="warn">{result.reason}（{result.count} / {result.threshold}）—— 未调用模型。</Notice>
          <Bar value={Math.min(result.count, result.threshold)} max={result.threshold} tone="warn" />
        </section>
      )}

      {content && (
        <section className="panel grid">
          <div className="row spread">
            <h3>
              讲评内容 {statusMeta && <span className={`badge ${statusMeta.tone}`}>{statusMeta.label}</span>}
            </h3>
            <span className="muted mono">{content.id}</span>
          </div>

          {result?.anonymized && (
            <div className="row">
              <span className="badge done">已匿名化</span>
              <span className="badge info">样本 {result.sampleCount} 人</span>
              <span className="badge todo">教师可见</span>
            </div>
          )}

          {!review && !(content.payload as any)?.generationError && (
            <p className="empty-hint">讲评生成中… Worker 处理完成后自动渲染。</p>
          )}
          {!review && (content.payload as any)?.generationError && (
            <Notice tone="err">
              讲评生成失败：{String((content.payload as any).generationError)}。可重新点击「基于真实提交生成讲评」重试。
            </Notice>
          )}

          {review && (
            <>
              <div className="row wrap">
                {review.generationMode && (
                  <span className={`badge ${review.generationMode === "model" ? "done" : "warn"}`}>
                    生成方式 {String(review.generationMode)}
                  </span>
                )}
                {review.model && <span className="badge info">模型 {String(review.model)}</span>}
                {review.fallbackReason && <span className="badge warn">已证据降级</span>}
              </div>
              <div className="grid two">
                <div className="card-list">
                  <h4>讲评大纲</h4>
                  <ol className="vlist numbered">
                    {(review.outline || []).map((o) => <li key={o}>{o}</li>)}
                  </ol>
                </div>
                <div className="card-list">
                  <h4>共性错因</h4>
                  <div className="row wrap">
                    {(review.commonCauses || []).map((c) => <span key={c} className="chip warn">{c}</span>)}
                  </div>
                  <h4 style={{ marginTop: 12 }}>对比演示</h4>
                  <ul className="plain">
                    {(review.examples || []).map((ex) => <li key={ex}>{ex}</li>)}
                  </ul>
                  <h4 style={{ marginTop: 12 }}>补救建议</h4>
                  <ul className="plain">
                    {(review.remedial || []).map((r) => <li key={r}>{r}</li>)}
                  </ul>
                </div>
              </div>

              <div>
                <h4>送模输入（已匿名，姓名/称谓已剥离）</h4>
                <ul className="anon-list">
                  {(review.anonymousInputs || (content.payload?.anonymousInputs as string[] | undefined) || []).map((a, i) => (
                    <li key={i}><span className="muted mono">#{i + 1}</span> {a}</li>
                  ))}
                </ul>
              </div>

              <div className="row">
                <button className="secondary" onClick={() => act("confirm")} disabled={busy || content.status === "published"}>教师确认</button>
                <button onClick={() => act("publish")} disabled={busy || content.status !== "confirmed"}>发布给学生</button>
                <button className="danger" onClick={() => act("reject")} disabled={busy || content.status === "published"}>驳回</button>
                {content.status === "published" && <span className="badge done">已发布并冻结，不可再编辑</span>}
              </div>
            </>
          )}
          <Raw data={result} />
        </section>
      )}
    </div>
  );
}

/* ============================================================
 * 学习诊断
 * ========================================================== */

type DiagEvidence = { id: string; kind: string; summary: string; kp?: string; at?: string };
type Diagnosis = {
  studentId?: string;
  mastery?: { kp: string; level: string; evidence?: string[] }[];
  trend?: string;
  evidenceEvents?: DiagEvidence[];
  studentVisible?: boolean;
  requiresConfirm?: boolean;
  message?: string;
  sampleCount?: number;
  threshold?: number;
};

const EVENT_KIND: Record<string, string> = { assignment: "作业", practice: "练习", help: "求助", tutoring: "辅导" };
const LEVEL_META: Record<string, { label: string; tone: string; pct: number }> = {
  needs_support: { label: "需支持", tone: "err", pct: 30 },
  mixed: { label: "混合", tone: "warn", pct: 55 },
  demonstrated: { label: "已掌握", tone: "good", pct: 90 },
  insufficient_outcome_data: { label: "证据不足", tone: "info", pct: 40 },
  // 兼容旧对照/模型字段
  weak: { label: "薄弱", tone: "err", pct: 30 },
  developing: { label: "发展中", tone: "warn", pct: 60 },
  strong: { label: "已掌握", tone: "good", pct: 90 },
};

export function DiagnosisPage() {
  const [studentId, setStudentId] = useState("stu-1");
  const [result, setResult] = useState<Record<string, any> | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [released, setReleased] = useState(false);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [subsLoaded, setSubsLoaded] = useState(false);
  const [history, setHistory] = useState<Content[]>([]);
  const [ovErr, setOvErr] = useState("");

  useEffect(() => {
    api<Sub[]>("/api/v1/skills/multimodal-grade")
      .then((items) => {
        setSubs(items || []);
        setOvErr("");
      })
      .catch((e) => setOvErr(errMsg(e)))
      .finally(() => setSubsLoaded(true));
    loadHistory();
  }, []);

  async function loadHistory() {
    try {
      setHistory((await api<Content[]>(classApiPath("/contents?skill=diagnosis"))) || []);
    } catch (e) {
      setOvErr(errMsg(e));
    }
  }

  async function openContent(id: string) {
    setResult(null);
    setReleased(false);
    setContent(await api<Content>(`/api/v1/contents/${id}`));
  }

  async function generate() {
    setBusy(true);
    setErr("");
    setResult(null);
    setContent(null);
    setReleased(false);
    try {
      const res = await api<Record<string, any>>("/api/v1/skills/diagnosis", {
        method: "POST",
        body: JSON.stringify({ studentId }),
      });
      setResult(res);
      if (res.intercepted) return;
      const done = await pollUntil<Content>(
        () => api<Content>(`/api/v1/contents/${res.contentId}`),
        (c) => (c.payload?.diagnosis as Diagnosis | undefined)?.mastery !== undefined,
        { attempts: 20 }
      );
      setContent(done ?? null);
      loadHistory();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function release() {
    if (!content) return;
    setBusy(true);
    setErr("");
    try {
      const res = await api<{ studentVisible: boolean; status: string }>(`/api/v1/skills/diagnosis/${content.id}/release`, {
        method: "POST",
        body: "{}",
      });
      setReleased(res.studentVisible === true);
      setContent(await api<Content>(`/api/v1/contents/${content.id}`));
      loadHistory();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  const diag = (result?.diagnosis as Diagnosis | undefined) ?? (content?.payload?.diagnosis as Diagnosis | undefined);
  const intercepted = result?.intercepted === true;
  const visible = released || content?.payload?.studentVisible === true || diag?.studentVisible === true;
  const mySubs = subs.filter((s) => s.studentId === studentId);
  const myScored = mySubs
    .filter((s) => s.score != null)
    .sort((a, b) => (a.submittedAt || "").localeCompare(b.submittedAt || ""));
  const dMax = Math.max(10, ...mySubs.map((s) => s.maxScore || 10));
  const dMean = myScored.length ? myScored.reduce((a, s) => a + (s.score as number), 0) / myScored.length : null;

  return (
    <div className="grid">
      <header className="page-head">
        <div>
          <h2>学习诊断</h2>
          <p className="muted">作答事件 &lt; 3 条只显示「样本不足」；每项结论绑定证据事件；教师确认前对学生不可见。</p>
        </div>
        <GuardChips items={["样本门槛 3", "结论绑定证据", "教师放行才对可见"]} />
      </header>

      <OverviewPanel title={`批改证据概览 · ${studentId || "未填学生"}`} note="证据概览 · 非诊断结论">
        {!subsLoaded ? (
          <p className="ov-empty">概览加载中…</p>
        ) : (
          <>
            <StatCards
              items={[
                { label: "该生批改提交", value: mySubs.length, hint: "诊断证据门槛 3 条由服务端核算" },
                { label: "已出分", value: myScored.length, hint: `满分 ${dMax}` },
                { label: "平均分", value: dMean == null ? "—" : dMean.toFixed(1), hint: "仅统计已出分提交" },
                { label: "历史诊断", value: history.length, hint: history.length ? "点击条目可查看" : "尚未生成" },
              ]}
            />
            <div className="ov-grid">
              <div>
                <h4>得分走势（按提交时间）</h4>
                {myScored.length ? (
                  <Sparkline values={myScored.map((s) => s.score as number)} max={dMax} />
                ) : (
                  <p className="ov-empty">该生暂无已出分提交</p>
                )}
              </div>
              <div>
                <h4>错因分布</h4>
                <HBars items={topFreq(mySubs.map((s) => s.errorCause))} tone="warn" empty="暂无错因记录" />
              </div>
              <div>
                <h4>历史诊断内容</h4>
                {history.length === 0 ? (
                  <p className="ov-empty">尚未生成过诊断</p>
                ) : (
                  <ul className="sub-list">
                    {history.map((c) => {
                      const m = CONTENT_STATUS[c.status] || { label: c.status, tone: "info" };
                      return (
                        <li key={c.id}>
                          <button className="sub-item secondary" onClick={() => openContent(c.id)}>
                            <span>
                              <b>{c.createdAt ? new Date(c.createdAt).toLocaleString() : "诊断内容"}</b>
                              <em>{c.id}</em>
                            </span>
                            <span className={`badge ${m.tone}`}>{m.label}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </>
        )}
        {ovErr && <Notice tone="err">{ovErr}</Notice>}
      </OverviewPanel>

      <section className="panel row">
        <label className="muted" style={{ minWidth: 180 }}>
          学生 ID
          <input value={studentId} onChange={(e) => setStudentId(e.target.value)} list="stu-ids" />
          <datalist id="stu-ids">
            {[...new Set(subs.map((s) => s.studentId).filter((id): id is string => Boolean(id)))].map((id) => (
              <option key={id} value={id} />
            ))}
            <option value="stu-unknown" />
          </datalist>
        </label>
        <button onClick={generate} disabled={busy} style={{ alignSelf: "flex-end" }}>{busy ? "生成中…" : "生成诊断"}</button>
        <span className="muted" style={{ alignSelf: "flex-end" }}>stu-unknown 演示样本不足拦截</span>
        {err && <p className="error">{err}</p>}
      </section>

      {intercepted && diag && (
        <section className="panel grid">
          <Notice tone="warn">样本不足：仅 {diag.sampleCount ?? result?.diagnosis?.sampleCount ?? 0} 条事件（门槛 {diag.threshold ?? 3} 条），不生成诊断结论。</Notice>
          <Bar value={Math.min(diag.sampleCount ?? 0, diag.threshold ?? 3)} max={diag.threshold ?? 3} tone="warn" />
        </section>
      )}

      {content && diag?.mastery && (
        <section className="panel grid">
          <div className="row spread">
            <h3>
              {diag.studentId || studentId} 的诊断报告
              <span className={`badge ${visible ? "done" : "todo"}`} style={{ marginLeft: 8 }}>
                {visible ? "已对学生开放" : "仅教师可见"}
              </span>
            </h3>
            <span className="muted mono">{content.id}</span>
          </div>
          {diag.trend && <div className="trend">趋势：{diag.trend}</div>}

          <div className="mastery-grid">
            {diag.mastery.map((m) => {
              const lv = LEVEL_META[m.level] || { label: m.level, tone: "info", pct: 50 };
              return (
                <div key={m.kp} className="mastery-card">
                  <div className="row spread">
                    <b>{m.kp}</b>
                    <span className={`badge ${lv.tone}`}>{lv.label}</span>
                  </div>
                  <Bar value={lv.pct} max={100} tone={lv.tone} />
                  <div className="row wrap">
                    <span className="muted">证据：</span>
                    {(m.evidence || []).map((id) => (
                      <span key={id} className="chip mono">{id}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <h4>证据事件（{diag.evidenceEvents?.length ?? 0}）</h4>
            <ol className="timeline">
              {(diag.evidenceEvents || []).map((ev) => (
                <li key={ev.id}>
                  <span className={`badge ${EVENT_KIND[ev.kind] ? "info" : "muted"}`}>{EVENT_KIND[ev.kind] || ev.kind}</span>
                  <div>
                    {ev.summary}
                    <div className="muted mono">{ev.id}{ev.kp ? ` · ${ev.kp}` : ""}{ev.at ? ` · ${new Date(ev.at).toLocaleString()}` : ""}</div>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="row">
            <button onClick={release} disabled={busy || visible}>{visible ? "已开放给学生" : "教师确认并向学生开放"}</button>
            {visible && <span className="badge done">个人报告已对学生可见</span>}
          </div>
          <Raw data={result} />
        </section>
      )}
    </div>
  );
}

/* ============================================================
 * 作答回放与原创性审查
 * ========================================================== */

type Snapshot = { version: number; content: string; createdAt: string; trigger: string };
type Timeline = { attemptId: string; snapshots: Snapshot[]; citations?: string[]; aiUsageNote?: string; policy?: string };
type SimItem = { fragment: string; source: string; similarity: number; location: string };
type SimReport = {
  attemptId: string;
  evidence?: SimItem[];
  note?: string;
  verdict: unknown;
  status?: "queued" | "running" | "succeeded";
  taskId?: string;
};

export function ReplayPage() {
  const [attemptId, setAttemptId] = useState("");
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [sim, setSim] = useState<SimReport | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [subs, setSubs] = useState<Sub[]>([]);
  const [subsLoaded, setSubsLoaded] = useState(false);
  const [ovErr, setOvErr] = useState("");

  useEffect(() => {
    api<Sub[]>("/api/v1/skills/multimodal-grade")
      .then((items) => {
        setSubs(items || []);
        setOvErr("");
      })
      .catch((e) => setOvErr(errMsg(e)))
      .finally(() => setSubsLoaded(true));
  }, []);

  const attempts = [...subs].sort((a, b) => (b.submittedAt || "").localeCompare(a.submittedAt || ""));
  const snapTotal = subs.reduce((a, s) => a + (s.snapshots?.length || 0), 0);
  const withSnaps = subs.filter((s) => (s.snapshots?.length || 0) > 0).length;

  async function loadTimeline(idArg?: string) {
    const id = (idArg ?? attemptId).trim();
    if (!id) return;
    setBusy(true);
    setErr("");
    setSim(null);
    try {
      setTimeline(await api<Timeline>(`/api/v1/skills/answer-replay/${id}/timeline`));
    } catch (e) {
      setTimeline(null);
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  async function loadSim() {
    const id = attemptId.trim();
    if (!id) return;
    setBusy(true);
    setErr("");
    try {
      let report = await api<SimReport>(`/api/v1/skills/answer-replay/${id}/similarity`);
      setSim(report);
      for (let attempt = 0; report.status === "queued" && attempt < 40; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 250));
        report = await api<SimReport>(`/api/v1/skills/answer-replay/${id}/similarity`);
        setSim(report);
      }
      if (report.status === "queued") {
        throw new Error("原创性证据仍在生成，请稍后重试");
      }
      if (report.verdict != null) {
        throw new Error("服务端不应返回学术不端结论");
      }
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid">
      <header className="page-head">
        <div>
          <h2>作答过程回放与原创性审查</h2>
          <p className="muted">
            教师只复核学生已保存的版本时间线与相似证据。快照由学生在学习台创建；服务端拒绝逐键采集，且永不自动给出违规结论。
          </p>
        </div>
        <GuardChips items={["教师只读复核", "逐键采集被拒绝", "verdict 恒为 null"]} />
      </header>

      <OverviewPanel title="最近 attempt 概览" note="只读概览 · attemptId 即提交 id">
        {!subsLoaded ? (
          <p className="ov-empty">概览加载中…</p>
        ) : attempts.length === 0 ? (
          <p className="ov-empty">暂无已落库提交。可在下方手动输入学生返回的 attemptId。</p>
        ) : (
          <>
            <StatCards
              items={[
                { label: "attempt 总数", value: attempts.length, hint: `${new Set(attempts.map((s) => s.studentId || s.id)).size} 名学生` },
                { label: "含快照", value: withSnaps, hint: "学生端 manual / interval 创建" },
                { label: "快照总数", value: snapTotal, hint: "教师只读，不能代写" },
              ]}
            />
            <ul className="sub-list">
              {attempts.map((s) => (
                <li key={s.id}>
                  <button
                    className={`sub-item secondary ${attemptId === s.id ? "active" : ""}`}
                    onClick={() => {
                      setAttemptId(s.id);
                      loadTimeline(s.id);
                    }}
                  >
                    <span>
                      <b>{s.studentId || s.id}</b>
                      <em>{s.id}{s.submittedAt ? ` · ${new Date(s.submittedAt).toLocaleString()}` : ""}</em>
                    </span>
                    <span className="row">
                      <span className="chip">{s.snapshots?.length || 0} 快照</span>
                      <StatusBadge status={s.status} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {ovErr && <Notice tone="err">{ovErr}</Notice>}
      </OverviewPanel>

      <section className="panel grid">
        <h3>按 attempt 加载</h3>
        <div className="row">
          <input
            style={{ flex: 1, minWidth: 220 }}
            value={attemptId}
            onChange={(e) => setAttemptId(e.target.value)}
            placeholder="粘贴学生返回的 attemptId"
          />
          <button onClick={() => loadTimeline()} disabled={busy || !attemptId.trim()}>查看时间线</button>
          <button className="secondary" onClick={loadSim} disabled={busy || !attemptId.trim()}>拉取相似证据</button>
        </div>
        {err && <Notice tone="err">{err}</Notice>}
        <Notice tone="info">学生端「作答与回看」负责 manual / interval 快照；教师端不能代替学生写入版本。</Notice>
      </section>

      <div className="cols">
        <section className="panel grid">
          <h3>版本时间线</h3>
          {!timeline && <p className="empty-hint">点选上方 attempt 或输入 attemptId 后加载时间线。</p>}
          {timeline && (
            <>
              <ol className="timeline">
                {timeline.snapshots.map((s) => (
                  <li key={s.version}>
                    <span className={`badge ${s.trigger === "manual" ? "info" : "muted"}`}>v{s.version} · {s.trigger === "manual" ? "主动" : "定时"}</span>
                    <div>
                      <p className="snap-text">{s.content}</p>
                      <span className="muted mono">{new Date(s.createdAt).toLocaleTimeString()}</span>
                    </div>
                  </li>
                ))}
              </ol>
              {timeline.policy && <span className="pill">{timeline.policy}</span>}
              {(timeline.citations?.length || timeline.aiUsageNote) && (
                <div className="row wrap">
                  {(timeline.citations || []).map((c) => <span key={c} className="chip">{c}</span>)}
                  {timeline.aiUsageNote && <span className="chip warn">AI：{timeline.aiUsageNote}</span>}
                </div>
              )}
            </>
          )}
        </section>

        <section className="panel grid">
          <h3>原创性审查证据</h3>
          {!sim && <p className="empty-hint">加载时间线后可拉取相似片段。</p>}
          {sim && (
            <>
              <Notice tone="info">
                {sim.status === "queued"
                  ? "原创性证据正在异步生成。"
                  : `${sim.note || "未发现可展示的相似片段"}（结论字段恒为空：不自动判定违规）`}
              </Notice>
              <p className="muted mono">verdict = {String(sim.verdict)}</p>
              {(sim.evidence || []).map((it, i) => (
                <div key={i} className="sim-card">
                  <div className="row spread">
                    <span className="muted">来源：{it.source}</span>
                    <span className={`badge ${it.similarity >= 0.8 ? "err" : it.similarity >= 0.6 ? "warn" : "info"}`}>
                      相似度 {Math.round(it.similarity * 100)}%
                    </span>
                  </div>
                  <Bar value={it.similarity} max={1} tone={it.similarity >= 0.8 ? "err" : "warn"} />
                  <div className="frag">{it.fragment}</div>
                  <span className="muted">{it.location}</span>
                </div>
              ))}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
