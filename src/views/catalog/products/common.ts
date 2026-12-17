import type { EnrichedProduct } from "@/core/data/catalog";

export const STATE_LABEL: Record<string, string> = { ok: "In stock", low: "Low stock", out: "Out of stock" };
export const STATE_COLOR: Record<string, string> = { ok: "#4f9a6a", low: "#c98a1b", out: "#d0643f" };
export const compact = (n: number): string => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n));
export const discountOf = (p: { price: number; compare: number | null }): number =>
  p.compare && p.compare > p.price ? Math.round((1 - p.price / p.compare) * 100) : 0;

export type SortKey = "updated" | "name-asc" | "name-desc" | "price-asc" | "price-desc" | "stock-asc" | "stock-desc" | "sold-desc" | "rating-desc";
type Cmp = (a: EnrichedProduct, b: EnrichedProduct) => number;
export const SORTS: Record<SortKey, Cmp> = {
  updated: (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  "name-asc": (a, b) => a.name.localeCompare(b.name), "name-desc": (a, b) => b.name.localeCompare(a.name),
  "price-asc": (a, b) => a.price - b.price, "price-desc": (a, b) => b.price - a.price,
  "stock-asc": (a, b) => a.total - b.total, "stock-desc": (a, b) => b.total - a.total,
  "sold-desc": (a, b) => b.sold - a.sold, "rating-desc": (a, b) => b.rating - a.rating,
};
export const isSortKey = (k: string): k is SortKey => k in SORTS;

export const TABS: [string, string][] = [["all", "All"], ["active", "Active"], ["draft", "Draft"], ["low", "Low stock"], ["out", "Out of stock"], ["archived", "Archived"]];
export const STATUS_KEYS = ["active", "draft", "archived", "low", "out"];
