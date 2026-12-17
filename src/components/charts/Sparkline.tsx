import { useId } from "react";

interface SparklineProps {
  values: number[];
  className?: string;
  style?: React.CSSProperties;
}

const W = 100;
const H = 40;
const PAD = 5;
const f = (n: number) => n.toFixed(2);
const clampY = (y: number) => Math.min(H - 1, Math.max(1, y));

/** Smooth gradient sparkline (Catmull-Rom curve). The end dot is an HTML span so the stretched SVG cannot squash it. */
export default function Sparkline({ values, className = "kpi2-chart", style }: SparklineProps) {
  const id = useId();
  const v = values.length > 1 ? values : [values[0] ?? 0, values[0] ?? 0];
  const max = Math.max(...v);
  const min = Math.min(...v);
  const span = max - min || 1;
  const flat = v.every((x) => x === v[0]);
  const pts = v.map((n, i) => [(i / (v.length - 1)) * W, flat ? H / 2 : PAD + (1 - (n - min) / span) * (H - PAD * 2)]);

  let d = `M${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const t = 0.17;
    d += ` C${f(p1[0] + (p2[0] - p0[0]) * t)},${f(clampY(p1[1] + (p2[1] - p0[1]) * t))} ${f(p2[0] - (p3[0] - p1[0]) * t)},${f(clampY(p2[1] - (p3[1] - p1[1]) * t))} ${f(p2[0])},${f(p2[1])}`;
  }
  const lastY = pts[pts.length - 1][1];

  return (
    <div className={className} style={style}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="currentColor" stopOpacity=".34" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path className="area" d={`${d} L100,40 L0,40Z`} fill={`url(#${id})`} />
        <path className="line" d={d} />
      </svg>
      <span className="kpi2-dot" style={{ top: `${f((lastY / H) * 100)}%` }} />
    </div>
  );
}
