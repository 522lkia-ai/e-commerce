import type { CSSProperties } from "react";

const COLOR = { out: "#d0643f", low: "#e0a030", ok: "#4f9a6a" } as const;

export default function StockBar({ total, reorder, max }: { total: number; reorder: number; max?: number }) {
  const state = total <= 0 ? "out" : total <= reorder ? "low" : "ok";
  const w = total <= 0 ? 0 : Math.max(6, Math.min(100, Math.round((total / (max || reorder * 3 || 1)) * 100)));
  return (
    <div className="stock-bar" style={{ "--tone": COLOR[state] } as CSSProperties} role="img" aria-label={`${total} in stock`}>
      <span style={{ width: `${w}%` }} />
    </div>
  );
}
