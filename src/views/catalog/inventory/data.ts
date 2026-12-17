import { OUTLETS, db, findItem, nextId, outletsTotal, skuItems, stockState, type SkuItem } from "@/core/data/catalog";

export type InvState = "ok" | "low" | "out" | "over";
export interface InvItem extends SkuItem {
  total: number;
  state: InvState;
  cover: number | null;
  value: number;
  at: number;
}

export type Tab = "stock" | "moves" | "po";

export const MOVE: Record<string, [icon: string, tone: string, name: string]> = {
  receive: ["ti-package-import", "sage", "Received"], sale: ["ti-shopping-cart", "sky", "Sold"], transfer: ["ti-arrows-exchange", "plum", "Transfer"],
  adjust: ["ti-adjustments", "gold", "Adjustment"], return: ["ti-arrow-back-up", "sage", "Return"], damage: ["ti-alert-triangle", "clay", "Written off"],
};

export const label = (i: { name: string; label: string }): string => i.name + (i.label ? " · " + i.label : "");

/** Every SKU with its stock totals; `at` is the count at the chosen outlet. */
export function buildItems(outlet: string): InvItem[] {
  return skuItems().map((i) => {
    const total = outletsTotal(i.outlets), daily = i.sold / 30;
    let st: InvState = stockState(total, i.reorder);
    if (st === "ok" && i.reorder > 0 && total > i.reorder * 6) st = "over";
    return { ...i, total, state: st, cover: daily > 0 ? Math.round(total / daily) : null, value: total * i.cost, at: outlet === "all" ? total : (i.outlets[outlet] || 0) };
  });
}

export const SORTS: Record<string, (a: InvItem, b: InvItem) => number> = {
  name: (a, b) => a.name.localeCompare(b.name) || a.label.localeCompare(b.label),
  "stock-asc": (a, b) => a.at - b.at, "stock-desc": (a, b) => b.at - a.at,
  "value-desc": (a, b) => b.value - a.value, "cover-asc": (a, b) => (a.cover ?? 1e9) - (b.cover ?? 1e9),
};

export const suggestedQty = (i: { reorder: number; total: number }): number => Math.max(i.reorder, Math.ceil((i.reorder * 3 - i.total) / 5) * 5);

export const outletOptions = (skip?: string) => OUTLETS.filter((o) => o.id !== skip).map((o) => ({ value: o.id as string, label: o.name }));


/** Writes a new stock count for one outlet (data layer, outside React render). */
export function setOutletStock(sku: string, outlet: string, qty: number): void {
  const it = findItem(sku);
  if (it) it.outlets[outlet] = qty;
}

export function moveStock(sku: string, from: string, to: string, qty: number): void {
  const it = findItem(sku);
  if (!it) return;
  it.outlets[from] -= qty;
  it.outlets[to] = (it.outlets[to] || 0) + qty;
}

export function receiveStock(sku: string, qty: number): void {
  const it = findItem(sku);
  if (it) it.outlets.main = (it.outlets.main || 0) + qty;
}

/** Creates and stores a purchase order. */
export function createPo(supplier: string, lines: { sku: string; qty: number }[]) {
  const po = {
    id: nextId("po"), supplier, status: "ordered", createdAt: new Date().toISOString(),
    items: lines.map((l) => { const it = findItem(l.sku)!; return { sku: l.sku, name: it.name + (it.label ? " · " + it.label : ""), qty: l.qty, cost: it.cost }; }),
  };
  db.pos.unshift(po);
  return po;
}
