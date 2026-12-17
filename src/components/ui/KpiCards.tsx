import { useEffect, useState } from "react";
import Sparkline from "@/components/charts/Sparkline";

export interface Kpi {
  label: string;
  icon: string;
  tone?: string;
  /** Counted up to; or pass `text` for a pre-formatted value. */
  value?: number;
  text?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  trend?: number[];
  delta?: string;
  deltaTone?: string;
  deltaIcon?: string;
  note?: string;
}

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCountUp(to: number, duration = 1100): number {
  const [v, setV] = useState(() => (reduceMotion() ? to : 0));
  useEffect(() => {
    if (reduceMotion()) {
      setV(to);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setV(to * (1 - Math.pow(1 - t, 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, duration]);
  return v;
}

function Count({ k }: { k: Kpi }) {
  const d = k.decimals ?? 0;
  const raw = useCountUp(k.value ?? 0);
  // a value that rounds to zero must not print as "-0"
  const v = Math.abs(raw) < 0.5 / 10 ** d ? 0 : raw;
  return <>{(k.prefix ?? "") + v.toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d }) + (k.suffix ?? "")}</>;
}

function KpiCard({ k, index, animate }: { k: Kpi; index: number; animate: boolean }) {
  return (
    <article className={`kpi2 tone-${k.tone ?? "gold"} ${animate ? "rise" : ""}`} style={animate ? { animationDelay: `${index * 70}ms` } : undefined}>
      <div className="flex items-center gap-3">
        <span className="kpi2-ico"><i className={`ti ${k.icon}`} /></span>
        <p className="kpi-label min-w-0 flex-1 leading-snug">{k.label}</p>
      </div>
      <div className="mt-5 flex items-end justify-between gap-3">
        <p className={`kpi2-value min-w-0${k.text != null ? " kpi2-text" : ""}`}>{k.text != null ? k.text : <Count k={k} />}</p>
        {k.trend && <Sparkline values={k.trend} />}
      </div>
      <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
        {k.delta && (
          <span className={`chip ${k.deltaTone ?? "chip-up"} kpi2-delta`}>
            {k.deltaIcon && <i className={`ti ${k.deltaIcon}`} />}{k.delta}
          </span>
        )}
        {k.note && <span className="text-[11px] leading-tight text-muted">{k.note}</span>}
      </div>
    </article>
  );
}

/** KPI card row (count-up number, sparkline, delta chip). `animate={false}` for live pages that re-render often. */
export default function KpiCards({ items, animate = true, className = "grid gap-4 sm:grid-cols-2 xl:grid-cols-4" }: { items: Kpi[]; animate?: boolean; className?: string }) {
  return (
    <section className={className} aria-label="Summary">
      {items.map((k, i) => <KpiCard key={k.label} k={k} index={i} animate={animate} />)}
    </section>
  );
}
