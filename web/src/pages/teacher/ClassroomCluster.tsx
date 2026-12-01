import { useEffect, useState } from "react";
import { api } from "../../api";

type Interaction = {
  id: string;
  prompt: string;
  status: string;
  answerCount: number;
};

type ClassroomCluster = {
  id: string;
  size: number;
  label: string;
  followUp: string;
  examples?: string[];
};

type ClassroomAnalysis = {
  skipped: boolean;
  reason?: string;
  mode?: string;
  answerCount: number;
  anonymous: boolean;
  countsAsGrade: boolean;
  clusters?: ClassroomCluster[];
};

export function ClassroomClusterPage() {
  const [interaction, setInteraction] = useState<Interaction | null>(null);
  const [prompt, setPrompt] = useState("为什么初等行变换不会改变方程组的解集？");
  const [closed, setClosed] = useState(false);
  const [analysis, setAnalysis] = useState<ClassroomAnalysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function restore() {
      const savedID = localStorage.getItem("campusclaw_classroom_session");
      if (savedID) {
        try {
          const restored = await api<Interaction>(`/api/v1/classroom/interactions/${encodeURIComponent(savedID)}`);
          if (!active) return;
          setInteraction(restored);
          setClosed(restored.status === "closed");
          return;
        } catch {
          localStorage.removeItem("campusclaw_classroom_session");
        }
      }
      const result = await api<{ interaction: Interaction | null }>("/api/v1/classroom/interactions/active");
      if (!active) return;
      if (result.interaction) {
        setInteraction(result.interaction);
        setClosed(false);
        localStorage.setItem("campusclaw_classroom_session", result.interaction.id);
      } else {
        setInteraction(null);
        setClosed(false);
      }
    }
    restore()
      .catch((value) => {
        if (active) setError(value instanceof Error ? value.message : String(value));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function start() {
    setBusy(true);
    setError("");
    setAnalysis(null);
    try {
      const result = await api<Interaction>("/api/v1/classroom/interactions", {
        method: "POST", body: JSON.stringify({ prompt: prompt.trim() }),
      });
      setInteraction(result);
      setClosed(false);
      localStorage.setItem("campusclaw_classroom_session", result.id);
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  async function refreshStatus() {
    if (!interaction) return;
    setBusy(true);
    setError("");
    try {
      const refreshed = await api<Interaction>(`/api/v1/classroom/interactions/${encodeURIComponent(interaction.id)}`);
      setInteraction(refreshed);
      setClosed(refreshed.status === "closed");
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  async function closeAndAnalyze() {
    if (!interaction) return;
    setBusy(true);
    setError("");
    try {
      if (!closed) {
        const closedInteraction = await api<Interaction>(`/api/v1/classroom/interactions/${encodeURIComponent(interaction.id)}/close`, {
          method: "POST", body: "{}",
        });
        setInteraction(closedInteraction);
        setClosed(true);
      }
      const result = await api<ClassroomAnalysis>("/api/v1/skills/classroom-cluster", {
        method: "POST", body: JSON.stringify({ sessionId: interaction.id }),
      });
      setAnalysis(result);
      setInteraction(null);
      setClosed(false);
      localStorage.removeItem("campusclaw_classroom_session");
    } catch (value) {
      setError(value instanceof Error ? value.message : String(value));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel grid">
      <div>
        <h2>课堂回答聚类</h2>
        <p className="muted">教师发起问题，学生提交回答；至少 5 名学生提交后才进行匿名归纳，最多 4 类，结果不计成绩。</p>
      </div>
      {loading && <p className="empty-hint">正在检查课堂互动状态…</p>}
      {error && <p className="notice err">{error}</p>}
      {!loading && !interaction && (
        <div className="grid">
          <label className="muted">课堂问题
            <textarea rows={3} value={prompt} onChange={(event) => setPrompt(event.target.value)} />
          </label>
          <button onClick={start} disabled={busy || !prompt.trim()}>{busy ? "正在创建…" : "发起课堂互动"}</button>
        </div>
      )}
      {interaction && (
        <article className="panel grid">
          <div className="row spread">
            <b>{closed ? "互动已关闭，等待分析" : "正在收集学生回答"}</b>
            <span className="pill">{closed ? "已关闭" : "收集中"}</span>
          </div>
          <p>{interaction.prompt}</p>
          <p className="muted">互动编号：{interaction.id}</p>
          <p className="muted">已收集 {interaction.answerCount || 0} 份有效回答。系统按学生去重，每人保留一份有效回答。</p>
          {!closed && interaction.answerCount < 5 && <p className="notice warn">至少需要 5 份不同学生的有效回答才会进行聚类；目前还差 {5 - interaction.answerCount} 份。</p>}
          {interaction.status === "closed" && <p className="notice warn">互动已关闭；如果分析服务暂时不可用，可以重新点击下方按钮重试。</p>}
          <div className="row wrap">
            <button className="secondary" onClick={refreshStatus} disabled={busy}>刷新回答人数</button>
            <button onClick={closeAndAnalyze} disabled={busy}>
              {busy ? "处理中…" : closed ? "重试分析" : "关闭收集并分析"}
            </button>
          </div>
        </article>
      )}
      {analysis && (
        <article className="panel grid">
          <div className="row spread">
            <h3>分析结果</h3>
            <span className="pill">{analysis.answerCount} 份有效回答</span>
          </div>
          {analysis.skipped ? (
            <p className="notice warn">本次未进行聚类：{analysis.reason || "有效回答不足 5 份"}</p>
          ) : (
            <>
              <p className="muted">分析方式：{analysis.mode === "model_summary" ? "AI 归纳" : "规则分组"} · 已匿名化 · 不计成绩</p>
              {(analysis.clusters || []).map((cluster) => (
                <section className="panel grid" key={cluster.id}>
                  <div className="row spread">
                    <b>{cluster.label}</b>
                    <span className="pill">{cluster.size} 人</span>
                  </div>
                  <p className="muted">典型回答（匿名）</p>
                  {(cluster.examples || []).map((example, index) => <p key={`${cluster.id}-example-${index}`}>{example}</p>)}
                  <p className="muted">教师追问建议</p>
                  <p>{cluster.followUp || "请进一步说明你的判断依据。"}</p>
                </section>
              ))}
            </>
          )}
          <button className="secondary" onClick={() => setAnalysis(null)}>完成查看</button>
        </article>
      )}
    </section>
  );
}
