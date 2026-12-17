import { useEffect, useState } from "react";
import { prefersReducedMotion, useReveal } from "./ready";

/** Horizontal bar that grows to `value`% when scrolled into view (CSS transitions live on `[data-bar]`). */
export function Bar({ value, className, replay }: { value: number; className?: string; replay?: unknown }) {
  const [ref, shown] = useReveal<HTMLSpanElement>(replay);
  return <span ref={ref} className={className} data-bar={value} style={{ width: shown ? `${value}%` : "0%" }} />;
}

/** Vertical bar of the mini chart (`[data-h]`). */
export function ColBar({ value, className }: { value: number; className: string }) {
  const [ref, shown] = useReveal<HTMLSpanElement>();
  return <span ref={ref} className={className} data-h={value} style={{ height: shown ? `${value}%` : "0%" }} />;
}

/** Progress ring (stroke-dashoffset animation). */
export function Ring({ value, c, className = "ring-fill", stroke = "#4f9a6a" }: { value: number; c: number; className?: string; stroke?: string }) {
  const [ref, shown] = useReveal<SVGCircleElement>();
  return (
    <circle
      ref={ref}
      className={className}
      cx={24} cy={24} r={19} fill="none" stroke={stroke} strokeWidth={5} strokeLinecap="round"
      data-ring=""
      strokeDasharray={c}
      style={{ strokeDashoffset: shown ? c * (1 - value / 100) : c }}
    />
  );
}

/** Number that counts up once when scrolled into view (1.4 s, ease-out cubic; instant for reduced motion). */
export function CountUp({ to, prefix = "", suffix = "", decimals = 0 }: { to: number; prefix?: string; suffix?: string; decimals?: number }) {
  const [ref, shown] = useReveal<HTMLSpanElement>();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!shown) return;
    if (prefersReducedMotion()) { const id = requestAnimationFrame(() => setValue(to)); return () => cancelAnimationFrame(id); }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / 1400);
      setValue(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [shown, to]);
  const text = prefix + value.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
  return <span ref={ref} data-count="">{text}</span>;
}
