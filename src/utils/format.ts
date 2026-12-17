/** Number and date formatting shared by every page (Indian digit grouping, rupee symbol). */
export const num = (n: number | string | null | undefined): string => Number(n || 0).toLocaleString("en-IN");

export const money = (n: number | string | null | undefined): string => "₹" + Math.round(Number(n || 0)).toLocaleString("en-IN");

export function moneyShort(value: number | string | null | undefined): string {
  const n = Number(value || 0);
  const trim = (v: number) => v.toFixed(2).replace(/\.?0+$/, "");
  if (n >= 1e7) return "₹" + trim(n / 1e7) + "Cr";
  if (n >= 1e5) return "₹" + trim(n / 1e5) + "L";
  if (n >= 1e4) return "₹" + trim(n / 1e3) + "k";
  return money(n);
}

export const pct = (a: number, b: number): number => (b ? Math.round((a / b) * 100) : 0);

export const fmtDate = (iso: string | number | Date): string =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const fmtDateTime = (iso: string | number | Date): string =>
  new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function ago(iso: string | number | Date): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  if (s < 86400 * 7) return Math.floor(s / 86400) + "d ago";
  return fmtDate(iso);
}

export const plural = (n: number, one: string, many?: string): string => n + " " + (n === 1 ? one : many || one + "s");
