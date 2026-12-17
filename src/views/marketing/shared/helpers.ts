/** Helpers shared by the seven Marketing & Promotions pages (port of the top of M_shop_marketing). */
import { db as cdb } from "@/core/data/catalog";
import type { FieldOption, FormValues } from "@/components/shop";
import { notify } from "@/core/ui/feedback";

export const DAYMS = 864e5;
export const catName = (id: string): string => cdb.categories.find((c) => c.id === id)?.name || "—";
export const brandName = (id: string): string => cdb.brands.find((b) => b.id === id)?.name || "—";
export const prodOf = (id: string) => cdb.products.find((p) => p.id === id);
export const CAT_OPTS = (): FieldOption[] => cdb.categories.map((c) => [c.id, c.name] as const);
export const BRAND_OPTS = (): FieldOption[] => cdb.brands.filter((b) => b.status === "active").map((b) => [b.id, b.name] as const);
export const PROD_OPTS = (): FieldOption[] => cdb.products.filter((p) => p.status !== "archived").map((p) => [p.id, p.name] as const);

/** ISO -> "YYYY-MM-DDTHH:mm" in local time (the datetime field value). */
export const toLocal = (iso: string): string => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
export const fromLocal = (v: string): string => new Date(v).toISOString();
export const newId = (p: string): string => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
/** Comparator on a key; descending by default (dir -1), ascending with dir 1. */
export const by = <T,>(get: (r: T) => string | number, dir = -1) => (a: T, b: T): number => (get(a) > get(b) ? 1 : get(a) < get(b) ? -1 : 0) * dir;
export const trail = (n: number): number[] => Array.from({ length: 7 }, (_, i) => Math.max(0, Math.round(n * (0.55 + i * 0.075))));
export const dupName = (n: string): string => (/ \(copy\)$/.test(n) ? n : n + " (copy)");

/** Moves active / scheduled / expired records along with the clock. Paused and draft ones are left as set by hand. */
export function syncWindow<T extends { status: string; startsAt: string; endsAt: string }>(list: T[], endStatus: T["status"]): T[] {
  const t = Date.now();
  list.forEach((r) => {
    if (r.status === "paused" || r.status === "draft") return;
    const s = +new Date(r.startsAt), e = +new Date(r.endsAt);
    r.status = (t > e ? endStatus : t < s ? "scheduled" : "active") as T["status"];
  });
  return list;
}

export function endsIn(iso: string): string {
  const d = Math.ceil((new Date(iso).getTime() - Date.now()) / DAYMS);
  return d < 0 ? "Ended" : d === 0 ? "Ends today" : `Ends in ${d}d`;
}

export async function copyText(t: string): Promise<void> {
  try { await navigator.clipboard.writeText(t); } catch {
    const ta = document.createElement("textarea");
    ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch { /* ignore */ }
    ta.remove();
  }
}
export const copyAndToast = (t: string) => copyText(t).then(() => notify.info(`Copied ${t}`));

export const CHANNEL: Record<string, [icon: string, label: string, tone: string]> = {
  email: ["ti-mail", "Email", "sky"], sms: ["ti-message", "SMS", "sage"], push: ["ti-bell", "Push", "plum"], social: ["ti-brand-instagram", "Social", "clay"], ads: ["ti-ad-2", "Paid ads", "gold"],
};

/* FormValues readers */
export const S = (v: FormValues[string] | undefined): string => (v == null ? "" : String(v));
export const N = (v: FormValues[string] | undefined): number => (typeof v === "number" ? v : Number(v) || 0);
