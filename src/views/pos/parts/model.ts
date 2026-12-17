import { db, findItem, OUTLETS, skuItems, type Outlet, type Product, type SkuItem } from "@/core/data/catalog";

/* POS terminal model (script.js M_pos): sells from the catalog store, so stock falls at the chosen outlet and every sale is
   written to the Inventory movement log. Everything here reads the mutable `db` and must be called during render of a
   "use no memo" component (or from an event handler). */

export const LOGO_NOTE = "Counter sale";

export type DiscType = "pct" | "amt";
export type PayMethod = "Cash" | "Card" | "UPI";
export type Cart = Map<string, number>;

export interface Line { it: SkuItem; qty: number }
export interface Card { p: Product; its: SkuItem[]; stock: number; from: number; multi: boolean }
export interface Totals { sub: number; disc: number; total: number; tax: number; count: number }

export const taxRate = (p: Product): number => Number(String(p.taxClass || "gst-18").replace("gst-", "")) || 0;
export const stockAt = (i: SkuItem, outlet: string): number => i.outlets[outlet] || 0;
export const outletOf = (id: string): Outlet => OUTLETS.find((o) => o.id === id) ?? OUTLETS[0];
export const sellable = (): Product[] => db.products.filter((p) => p.status === "active" && (!p.channels || p.channels.pos !== false));

/** One number per receipt: count distinct POS refs (a sale logs one movement per cart line, all with the same ref). */
export const receiptNo = (): string => "POS-" + (1100 + new Set(db.movements.filter((m) => /^POS-/.test(m.ref)).map((m) => m.ref)).size);

export function productCards(cat: string, query: string, outlet: string): Card[] {
  const q = query.trim().toLowerCase(), items = skuItems();
  return sellable()
    .filter((p) => (!cat || p.catId === cat) && (!q || (p.name + " " + p.sku + " " + items.filter((i) => i.product.id === p.id).map((i) => i.sku).join(" ")).toLowerCase().includes(q)))
    .map((p) => {
      const its = items.filter((i) => i.product.id === p.id), stock = its.reduce((s, i) => s + stockAt(i, outlet), 0), prices = its.map((i) => i.price);
      return { p, its, stock, from: Math.min(...prices), multi: its.length > 1 };
    })
    .sort((a, b) => a.p.name.localeCompare(b.p.name));
}

export function lines(cart: Cart): Line[] {
  const out: Line[] = [];
  cart.forEach((qty, sku) => { const it = findItem(sku); if (it) out.push({ it, qty }); });
  return out;
}

export function totals(ls: Line[], discValue: string, dt: DiscType): Totals {
  const sub = ls.reduce((s, l) => s + l.it.price * l.qty, 0), dv = Number(discValue) || 0;
  const disc = Math.min(sub, dt === "pct" ? (sub * Math.min(dv, 100)) / 100 : dv), total = Math.max(0, sub - disc), k = sub ? total / sub : 0;
  const tax = ls.reduce((s, l) => { const r = taxRate(l.it.product); return s + (l.it.price * l.qty * k * r) / (100 + r); }, 0);
  return { sub, disc, total: Math.round(total), tax, count: ls.reduce((s, l) => s + l.qty, 0) };
}

/** Counter figures for the last 7 days, from the POS sales in the Inventory movement log (every outlet). */
export function counterStats(): { amt: number; bills: number; items: number } {
  const since = Date.now() - 7 * 864e5, bills = new Map<string, { amt: number; n: number }>();
  db.movements.forEach((m) => {
    if (m.type !== "sale" || m.by !== "POS" || new Date(m.t).getTime() < since) return;
    const it = findItem(m.sku), b = bills.get(m.ref) || { amt: 0, n: 0 };
    b.amt += (it ? it.price : 0) * -m.qty; b.n += -m.qty; bills.set(m.ref, b);
  });
  const all = [...bills.values()];
  return { amt: all.reduce((s, b) => s + b.amt, 0), bills: bills.size, items: all.reduce((s, b) => s + b.n, 0) };
}

/** The terminal opens on a sale in progress: four best sellers by revenue, in stock (2+) at this outlet; the third at qty 2. */
export function demoCart(outlet: string): Cart {
  const seen = new Set<string>(), cart: Cart = new Map();
  skuItems()
    .filter((i) => i.product.status === "active" && stockAt(i, outlet) >= 2)
    .sort((a, b) => b.sold * b.price - a.sold * a.price)
    .filter((i) => !seen.has(i.product.id) && !!seen.add(i.product.id))
    .slice(0, 4)
    .forEach((i, k) => cart.set(i.sku, k === 2 ? 2 : 1));
  return cart;
}

/** Quick cash: the exact amount, then the next round notes above it. */
export function quickCash(total: number): number[] {
  return total ? [total, ...[100, 500, 1000, 2000].map((n) => Math.ceil(total / n) * n)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4) : [];
}
