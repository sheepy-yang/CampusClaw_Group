export type Snapshot = { version: number; content: string; createdAt: string; trigger: string };
export type Timeline = {
  attemptId: string;
  snapshots?: Snapshot[] | null;
  citations?: string[] | null;
  aiUsageNote?: string;
  policy?: string;
};

// 服务端对无快照 attempt 返回 snapshots/citations 为 null，视图必须空安全。
export function ReplayTimelineView({ timeline }: { timeline: Timeline }) {
  const snaps = timeline.snapshots || [];
  const cites = timeline.citations || [];
  return (
    <>
      {snaps.length === 0 ? (
        <p className="empty-hint">该 attempt 尚无保存的版本。学生在学习台保存 manual / interval 快照后此处可见。</p>
      ) : (
        <ol className="timeline">
          {snaps.map((s) => (
            <li key={s.version}>
              <span className={`badge ${s.trigger === "manual" ? "info" : "muted"}`}>
                v{s.version} · {s.trigger === "manual" ? "主动" : "定时"}
              </span>
              <div>
                <p className="snap-text">{s.content}</p>
                <span className="muted mono">{new Date(s.createdAt).toLocaleTimeString()}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
      {timeline.policy && <span className="pill">{timeline.policy}</span>}
      {(cites.length > 0 || timeline.aiUsageNote) && (
        <div className="row wrap">
          {cites.map((c) => <span key={c} className="chip">{c}</span>)}
          {timeline.aiUsageNote && <span className="chip warn">AI：{timeline.aiUsageNote}</span>}
        </div>
      )}
    </>
  );
}