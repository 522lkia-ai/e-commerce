/* Store Management helpers (the helper block of `M_modules_pages_store`). */
import type { Kpi } from "@/components/engine";
import { rng } from "@/core/data/mstore";

/** "YYYY-MM-DD", n days from today. */
export const day = (n: number): string => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
export const isoAgo = (days: number, hours = 0): string => new Date(Date.now() - days * 864e5 - hours * 36e5).toISOString();
export const cap = (s: string): string => String(s).replace(/^./, (c) => c.toUpperCase());
export const urlOk = (v: unknown): string => (!v || /^https?:\/\/\S+\.\S+/.test(String(v)) ? "" : "Enter a full URL starting with https://");
export const linkOk = (v: unknown): string => (/^(\/|#|https?:\/\/)\S*$/.test(String(v)) ? "" : "Use a path like /shop or a full https:// URL.");
export const kp = (label: string, value: number, icon: string, tone: string, note: string, extra: Partial<Kpi> = {}): Kpi => ({ label, value, icon, tone, note, ...extra });
/** Deterministic little KPI sparkline. */
export const trend = (seed: number, n = 7): number[] => { const r = rng(seed); let v = r.int(8, 16); return Array.from({ length: n }, () => (v += r.int(-2, 4))); };
