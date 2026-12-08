import type { ReactNode } from "react";

export const LEVEL_META: Record<string, { label: string; tone: string; pct: number }> = {
  needs_support: { label: "需支持", tone: "err", pct: 30 },
  mixed: { label: "混合", tone: "warn", pct: 55 },
  demonstrated: { label: "已掌握", tone: "good", pct: 90 },
  insufficient_outcome_data: { label: "证据不足", tone: "info", pct: 40 },
  weak: { label: "薄弱", tone: "err", pct: 30 },
  developing: { label: "发展中", tone: "warn", pct: 60 },
  strong: { label: "已掌握", tone: "good", pct: 90 },
};

export function Bar({ value, max, tone = "accent" }: { value: number; max: number; tone?: string }) {
  const pct = Math.max(0, Math.min(100, Math.round((value / (max || 1)) * 100)));
  return (
    <div className={`meter ${tone}`}>
      <div className="fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

/* 只读概览可视化：全部数值由调用方从服务端 GET 响应计算，组件不做任何请求。 */

export function OverviewPanel({
  title,
  note = "只读概览 · 来自已落库数据",
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="panel ov grid">
      <div className="ov-head">
        <h3>{title}</h3>
        <span className="badge muted">{note}</span>
      </div>
      {children}
    </section>
  );
}

export function StatCards({
  items,
}: {
  items: { label: string; value: ReactNode; hint?: string; tone?: string }[];
}) {
  return (
    <div className="ov-cards">
      {items.map((it) => (
        <div key={it.label} className={`ov-card ${it.tone || ""}`}>
          <span className="lbl">{it.label}</span>
          <b>{it.value}</b>
          {it.hint && <span className="hint">{it.hint}</span>}
        </div>
      ))}
    </div>
  );
}

export function Histogram({ buckets }: { buckets: { label: string; count: number }[] }) {
  const peak = Math.max(1, ...buckets.map((b) => b.count));
  return (
    <div className="hist">
      {buckets.map((b) => (
        <div key={b.label} className={`hist-col ${b.count === 0 ? "zero" : ""}`}>
          <span className="n">{b.count}</span>
          <div className="hist-track">
            <div className="bar" style={{ height: `${Math.round((b.count / peak) * 100)}%` }} />
          </div>
          <span className="lbl">{b.label}</span>
        </div>
      ))}
    </div>
  );
}

export function HBars({
  items,
  tone = "accent",
  empty = "暂无数据",
}: {
  items: { label: string; count: number }[];
  tone?: string;
  empty?: string;
}) {
  if (items.length === 0) return <p className="ov-empty">{empty}</p>;
  const peak = Math.max(...items.map((i) => i.count));
  return (
    <div className="hbars">
      {items.map((i) => (
        <div key={i.label} className="hbar">
          <span className="lbl" title={i.label}>{i.label}</span>
          <span className={`track ${tone}`}>
            <span className="fill" style={{ width: `${Math.round((i.count / peak) * 100)}%` }} />
          </span>
          <b>{i.count}</b>
        </div>
      ))}
    </div>
  );
}

export function Sparkline({ values, max }: { values: number[]; max: number }) {
  if (values.length === 0) return null;
  const w = 240;
  const h = 60;
  const pad = 8;
  const pts = values.map((v, i) => {
    const x = values.length === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (values.length - 1);
    const y = h - pad - (Math.max(0, Math.min(max, v)) / (max || 1)) * (h - 2 * pad);
    return [x, y] as const;
  });
  const line = pts.map((p) => `${p[0]},${p[1]}`).join(" ");
  const area = `${pts[0][0]},${h - pad} ${line} ${pts[pts.length - 1][0]},${h - pad}`;
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="得分走势">
      <polygon points={area} fill="rgba(31,122,107,0.12)" />
      <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
      {pts.map((p, i) => (
        <circle key={i} cx={p[0]} cy={p[1]} r="2.6" fill="var(--accent)" />
      ))}
    </svg>
  );
}

export function scoreBuckets(scores: number[], max: number, n = 5) {
  const step = (max || 1) / n;
  const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));
  return Array.from({ length: n }, (_, i) => {
    const lo = i * step;
    const hi = (i + 1) * step;
    const count = scores.filter((v) => v >= lo && (i === n - 1 ? v <= hi : v < hi)).length;
    return { label: `${fmt(lo)}–${fmt(hi)}`, count };
  });
}

export function topFreq(values: (string | undefined)[], limit = 6) {
  const m = new Map<string, number>();
  for (const v of values) if (v) m.set(v, (m.get(v) || 0) + 1);
  return [...m.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}