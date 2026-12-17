import { useId, type CSSProperties } from "react";
import { PALETTE } from "./palette";
import { num } from "@/utils/format";

type Fmt = (n: number) => string;

function smoothPath(pts: number[][]): string {
  const f = (n: number) => n.toFixed(1);
  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.18;
    d += ` C${f(p1[0] + (p2[0] - p0[0]) * t)},${f(p1[1] + (p2[1] - p0[1]) * t)} ${f(p2[0] - (p3[0] - p1[0]) * t)},${f(p2[1] - (p3[1] - p1[1]) * t)} ${f(p2[0])},${f(p2[1])}`;
  }
  return d;
}

export interface LineSeries { name?: string; data: number[]; color?: string }

interface LineChartProps {
  labels: string[];
  series: LineSeries[];
  height?: number;
  fmt?: Fmt;
}

/** Smooth multi-series line chart with a gradient under the first series. */
export function LineChart({ labels, series, height = 240, fmt = num }: LineChartProps) {
  const id = useId();
  const W = 640, H = height, L = 44, R = 12, T = 14, B = 28;
  const all = series.flatMap((s) => s.data);
  const max = Math.max(...all, 1);
  const min = Math.min(0, ...all);
  const span = max - min || 1;
  const x = (i: number) => L + (i / Math.max(1, labels.length - 1)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - min) / span) * (H - T - B);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((k) => min + span * k);
  const step = Math.ceil(labels.length / 8);

  return (
    <>
      {series.length > 1 && (
        <div className="mb-2 flex flex-wrap gap-4 text-[11px] text-muted">
          {series.map((s, i) => (
            <span key={s.name} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: s.color ?? PALETTE[i] }} />{s.name}
            </span>
          ))}
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Line chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeDasharray="3 4" />
            <text x={L - 8} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)">{fmt(Math.round(t))}</text>
          </g>
        ))}
        {labels.map((l, i) =>
          i % step === 0 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor={i === labels.length - 1 ? "end" : i === 0 ? "start" : "middle"} fontSize="10" fill="var(--muted)">{l}</text>
          ) : null,
        )}
        {series.map((s, si) => {
          const color = s.color ?? PALETTE[si];
          const pts = s.data.map((v, i) => [x(i), y(v)]);
          const d = smoothPath(pts);
          return (
            <g key={si}>
              {si === 0 && (
                <>
                  <defs>
                    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={color} stopOpacity=".28" />
                      <stop offset="1" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={`${d} L${x(s.data.length - 1)},${H - B} L${x(0)},${H - B}Z`} fill={`url(#${id})`} />
                </>
              )}
              <path d={d} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              {s.data.map((v, i) => (
                <circle key={i} cx={x(i)} cy={y(v)} r={labels.length > 24 ? 0 : 3} fill={color} stroke="var(--surface)" strokeWidth="1.5">
                  <title>{`${s.name ?? ""} ${labels[i]}: ${fmt(v)}`}</title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
    </>
  );
}

interface BarChartProps {
  labels: string[];
  data: number[];
  color?: string;
  height?: number;
  fmt?: Fmt;
}

export function BarChart({ labels, data, color = "#c98a1b", height = 220, fmt = num }: BarChartProps) {
  const W = 640, H = height, L = 44, R = 8, T = 12, B = 28;
  const max = Math.max(...data, 1);
  const bw = (W - L - R) / data.length;
  const step = Math.ceil(labels.length / 10);
  const gy = (k: number) => T + (1 - k) * (H - T - B);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label="Bar chart">
      {[0, 0.5, 1].map((k) => (
        <g key={k}>
          <line x1={L} x2={W - R} y1={gy(k)} y2={gy(k)} stroke="var(--line)" strokeDasharray="3 4" />
          <text x={L - 8} y={gy(k) + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)">{fmt(Math.round(max * k))}</text>
        </g>
      ))}
      {data.map((v, i) => {
        const h = (v / max) * (H - T - B);
        const bx = L + i * bw + bw * 0.18;
        return (
          <g key={i}>
            <rect x={bx} y={H - B - h} width={bw * 0.64} height={Math.max(h, 1)} rx="4" fill={color} opacity={0.55 + 0.45 * (v / max)}>
              <title>{`${labels[i]}: ${fmt(v)}`}</title>
            </rect>
            {i % step === 0 && <text x={bx + bw * 0.32} y={H - 8} textAnchor="middle" fontSize="10" fill="var(--muted)">{labels[i]}</text>}
          </g>
        );
      })}
    </svg>
  );
}

export interface Segment { label: string; value: number; color?: string }

interface DonutProps {
  segments: Segment[];
  big?: string;
  small?: string;
  size?: string;
  fmt?: Fmt;
}

export function Donut({ segments, big = "", small = "", size = "9rem", fmt = num }: DonutProps) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const conic = segments
    .map((s, i) => {
      const from = segments.slice(0, i).reduce((a, x) => a + x.value, 0) / total * 100;
      const to = from + (s.value / total) * 100;
      return `${s.color ?? PALETTE[i]} ${from}% ${to}%`;
    })
    .join(", ");
  const style = { "--size": size, "--conic": `conic-gradient(${conic || "var(--line) 0 100%"})` } as CSSProperties;
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <div className="donut" style={style} role="img" aria-label="Donut chart">
        <div><b className="text-xl font-extrabold text-ink">{big}</b><span className="text-[10px] text-muted">{small}</span></div>
      </div>
      <ul className="grid gap-1.5 text-xs">
        {segments.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2.5">
            <span className="size-2.5 rounded-full" style={{ background: s.color ?? PALETTE[i] }} />
            <span className="min-w-[5rem] text-muted">{s.label}</span>
            <b className="tabular-nums text-ink">{fmt(s.value)}</b>
            <span className="w-9 text-right tabular-nums text-muted">{Math.round((s.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface HBarItem { label: string; value: number; sub?: string; color?: string }

export function HBars({ items, fmt = num, max }: { items: HBarItem[]; fmt?: Fmt; max?: number }) {
  const m = max || Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-3">
      {items.map((it, i) => (
        <li key={it.label}>
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-semibold text-ink">{it.label}</span>
            <b className="tabular-nums text-ink">{fmt(it.value)}</b>
          </div>
          <div className="track mt-1.5" style={{ "--tone": it.color ?? PALETTE[i % PALETTE.length] } as CSSProperties}>
            <span style={{ width: `${Math.round((it.value / m) * 100)}%` }} />
          </div>
          {it.sub && <p className="mt-1 text-[10px] text-muted">{it.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const top = steps[0].value || 1;
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-ink">{s.label}</span>
            <span className="tabular-nums text-muted">
              {num(s.value)} · {Math.round((s.value / top) * 100)}%
              {i > 0 && <span className="text-orange-700"> (−{Math.round((1 - s.value / steps[i - 1].value) * 100)}%)</span>}
            </span>
          </div>
          <div className="mt-1.5 flex justify-center">
            <span className="block h-6 rounded-lg" style={{ width: `${Math.max(4, (s.value / top) * 100)}%`, background: `linear-gradient(90deg,${PALETTE[i % PALETTE.length]},${PALETTE[i % PALETTE.length]}aa)` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
