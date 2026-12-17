import { useEffect, useState, type CSSProperties } from "react";
import { prefersReducedMotion, useRevealed } from "./motionHooks";

interface CountProps {
  to: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}

function format(v: number, { prefix = "", suffix = "", decimals = 0 }: Omit<CountProps, "to">): string {
  return prefix + v.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
}

/** Animated counter (ease-out cubic, 1.4 s) that starts when scrolled into view; the final value is shown at once for reduced motion. */
export function Count({ to, prefix, suffix, decimals }: CountProps) {
  const [ref, seen] = useRevealed<HTMLSpanElement>();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!seen) return;
    let frame = 0;
    if (prefersReducedMotion()) {
      frame = requestAnimationFrame(() => setValue(to));
      return () => cancelAnimationFrame(frame);
    }
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - start) / 1400));
      setValue(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [seen, to]);
  return <span ref={ref}>{format(value, { prefix, suffix, decimals })}</span>;
}

/** Horizontal progress bar: width grows from 0 to `pct`% on reveal (CSS transition on `[data-bar]`). */
export function Bar({ pct, className = "" }: { pct: number; className?: string }) {
  const [ref, seen] = useRevealed<HTMLSpanElement>();
  return <span ref={ref} data-bar={pct} className={className} style={{ width: seen ? `${pct}%` : "0%" }} />;
}

/** Vertical bar: height grows from 0 to `pct`% on reveal. */
export function VBar({ pct, className = "", style }: { pct: number; className?: string; style?: CSSProperties }) {
  const [ref, seen] = useRevealed<HTMLSpanElement>();
  return <span ref={ref} data-h={pct} className={className} style={{ ...style, height: seen ? `${pct}%` : "0%" }} />;
}

/** Progress ring circle (stroke-dashoffset animates on reveal). Pair with a track circle in the same <svg>. */
export function RingFill({ value, color, width, circumference = 251.33 }: { value: number; color: string; width: number; circumference?: number }) {
  const [ref, seen] = useRevealed<SVGCircleElement>();
  return (
    <circle
      ref={ref}
      data-ring
      className="ring-fill"
      cx="50"
      cy="50"
      r="40"
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={circumference}
      style={{ strokeDashoffset: seen ? circumference * (1 - value / 100) : circumference }}
    />
  );
}
