/* Support & Communication helpers (the helper block of `M_modules_pages_support`). */
import type { Kpi } from "@/components/engine";
import { rng } from "@/core/data/mstore";

export const isoAgo = (days: number, hours = 0, mins = 0): string => new Date(Date.now() - days * 864e5 - hours * 36e5 - mins * 6e4).toISOString();
export const cap = (s: string): string => String(s).replace(/^./, (c) => c.toUpperCase());
export const kp = (label: string, value: number, icon: string, tone: string, note: string, extra: Partial<Kpi> = {}): Kpi => ({ label, value, icon, tone, note, ...extra });
/** Deterministic little KPI sparkline. */
export const trend = (seed: number, n = 7): number[] => { const r = rng(seed); let v = r.int(8, 16); return Array.from({ length: n }, () => (v += r.int(-2, 4))); };
/** 45m, 3h 20m, 2d 4h. */
export const dur = (ms: number): string => {
  const m = Math.max(0, Math.round(ms / 6e4));
  if (m < 60) return m + "m";
  const h = Math.floor(m / 60);
  return h < 48 ? h + "h " + (m % 60) + "m" : Math.floor(h / 24) + "d " + (h % 24) + "h";
};

/** One bubble of a ticket / contact-message conversation. */
export interface ThreadMsg { from: "customer" | "agent"; name?: string; text: string; at: string }
