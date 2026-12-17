/** Date helpers for the shop pages (ported from shop/common.js). */

export const isoDay = (iso: string): string => iso.slice(0, 10);
/** ISO string -> value for <input type="date"> in local time. */
export const toInputDate = (iso: string): string => (iso ? new Date(new Date(iso).getTime() - new Date(iso).getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : "");
/** <input type="date"> value -> ISO string (start of day, or end of day with `end`). */
export const fromInputDate = (v: string, end = false): string => (v ? new Date(v + (end ? "T23:59:59" : "T00:00:00")).toISOString() : "");
/** Whole days from now (or `now`) until `iso`; negative when past. */
export const daysFrom = (iso: string, now: number = Date.now()): number => Math.ceil((new Date(iso).getTime() - now) / 864e5);
/** Counts (or sums, via valueOf) per day for the last n days, oldest first. */
export function lastDays<T>(n: number, items: T[], dateOf: (x: T) => string, valueOf: (x: T) => number = () => 1): number[] {
  const out: number[] = Array(n).fill(0);
  const now = new Date();
  now.setHours(23, 59, 59, 999);
  items.forEach((x) => {
    const k = n - 1 - Math.floor((now.getTime() - new Date(dateOf(x)).getTime()) / 864e5);
    if (k >= 0 && k < n) out[k] += valueOf(x);
  });
  return out;
}
