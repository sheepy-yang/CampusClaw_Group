import { useEffect, useState } from "react";
import { api } from "../../api";
import { Bar, LEVEL_META, OverviewPanel } from "../../components/EvalViz";

type Mastery = { kp: string; level: string; evidence?: string[] };
type DiagnosisContent = {
  id: string;
  updatedAt?: string;
  payload?: { sampleCount?: number; diagnosis?: { mastery?: Mastery[]; trend?: string; message?: string } };
};
type ReviewContent = {
  id: string;
  updatedAt?: string;
  payload?: {
    review?: { outline?: string[]; commonCauses?: string[]; remedial?: string[]; inputCount?: number };
  };
};

function errMsg(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}

export function FeedbackPage() {
  const [diags, setDiags] = useState<DiagnosisContent[] | null>(null);
  const [reviews, setReviews] = useState<ReviewContent[] | null>(null);
  const [diagErr, setDiagErr] = useState("");
  const [reviewErr, setReviewErr] = useState("");

  useEffect(() => {
    api<DiagnosisContent[]>("/api/v1/skills/diagnosis/mine")
      .then((items) => setDiags(items || []))
      .catch((e) => setDiagErr(errMsg(e)));
    api<ReviewContent[]>("/api/v1/skills/class-review/published")
      .then((items) => setReviews(items || []))
      .catch((e) => setReviewErr(errMsg(e)));
  }, []);

  return (
    <div className="grid">
      <header className="page-head">
        <div>
          <h2>反馈与诊断</h2>
          <p className="muted">只读查看教师已发布的本人学习诊断与班级讲评；未发布内容不会出现在这里。</p>
        </div>
      </header>

      <OverviewPanel title="我的学习诊断" note="只读 · 教师已发布">
        {diagErr && <p className="notice err">{diagErr}</p>}
        {!diags && !diagErr && <p className="ov-empty">加载中…</p>}
        {diags && diags.length === 0 && (
          <p className="ov-empty">暂无已发布的诊断。教师生成并发布后此处可见。</p>
        )}
        {(diags || []).map((d) => {
          const mastery = d.payload?.diagnosis?.mastery || [];
          return (
            <div className="card-list grid" key={d.id}>
              <div className="row spread">
                <b className="mono">{d.id}</b>
                <span className="chip">样本 {d.payload?.sampleCount ?? 0}</span>
              </div>
              {mastery.length === 0 ? (
                <p className="ov-empty">该诊断暂无知识点掌握度数据。</p>
              ) : (
                <div className="hbars">
                  {mastery.map((m) => {
                    const meta = LEVEL_META[m.level] || { label: m.level, tone: "info", pct: 40 };
                    return (
                      <div className="hbar" key={m.kp}>
                        <span className="lbl" title={m.kp}>{m.kp}</span>
                        <Bar value={meta.pct} max={100} tone={meta.tone} />
                        <b>{meta.label}</b>
                      </div>
                    );
                  })}
                </div>
              )}
              {d.payload?.diagnosis?.trend && <p className="muted">趋势：{d.payload.diagnosis.trend}</p>}
              {d.updatedAt && <span className="muted">发布于 {new Date(d.updatedAt).toLocaleString()}</span>}
            </div>
          );
        })}
      </OverviewPanel>

      <OverviewPanel title="班级讲评（已发布）" note="只读 · 匿名化">
        {reviewErr && <p className="notice err">{reviewErr}</p>}
        {!reviews && !reviewErr && <p className="ov-empty">加载中…</p>}
        {reviews && reviews.length === 0 && <p className="ov-empty">暂无已发布的班级讲评。</p>}
        {(reviews || []).map((r) => {
          const review = r.payload?.review || {};
          return (
            <div className="card-list grid" key={r.id}>
              <div className="row spread">
                <b className="mono">{r.id}</b>
                <span className="chip">匿名样本 {review.inputCount ?? "—"}</span>
              </div>
              {(review.outline || []).length > 0 && (
                <ol className="vlist numbered">
                  {(review.outline || []).map((o) => <li key={o}>{o}</li>)}
                </ol>
              )}
              {(review.commonCauses || []).length > 0 && (
                <div className="row wrap">
                  {(review.commonCauses || []).map((c) => <span key={c} className="chip warn">{c}</span>)}
                </div>
              )}
              {(review.remedial || []).length > 0 && (
                <ul className="plain">
                  {(review.remedial || []).map((s) => <li key={s}>{s}</li>)}
                </ul>
              )}
              {r.updatedAt && <span className="muted">发布于 {new Date(r.updatedAt).toLocaleString()}</span>}
            </div>
          );
        })}
      </OverviewPanel>
    </div>
  );
}