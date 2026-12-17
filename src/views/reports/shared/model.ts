import { allProducts, cat as catOf, OUTLETS, skuItems, TONE_HEX, type EnrichedProduct } from "@/core/data/catalog";
import { CITIES, NAMES, rng } from "@/core/data/mstore";
import { PALETTE } from "@/components/charts/palette";
import type { PillTone } from "@/components/ui/Pill";
import { biz, buckets, DEVICES, fmtDay, segments, SOURCES, split, sum, type Biz } from "@/views/dashboard/shared/model";

/**
 * Report-only models, ported from modules/pages/reports.js. Every figure comes from the shared dashboard model (`biz`)
 * and the live demo catalog, so a range shows the same revenue, orders and sessions on every dashboard and report.
 */
export const pctOf = (a: number, b: number): number => (b ? (a / b) * 100 : 0);
export const f1 = (n: number): string => n.toFixed(1);
const dayLabel = (d: Date) => d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
export const GST: Record<string, number> = { "cat-grocery": 0.05, "cat-fit": 0.12 };
export const gstOf = (id: string): number => GST[id] ?? 0.18;

/* ---------------- revenue model ---------------- */
export interface CatRev { id: string; name: string; tone: string; units: number; gross: number; cost: number; discounts: number; refunds: number; net: number; tax: number; margin: number; color: string }

export function rev(range: number) {
  const m = biz(range);
  const r = rng(range + 77);
  const dr = 0.062 + r() * 0.02;
  const fr = 0.026 + r() * 0.01;
  const gross = Math.round(m.gross);
  const discounts = Math.round(gross * dr);
  const refunds = Math.round(gross * fr);
  const net = gross - discounts - refunds;
  const byCat: Record<string, CatRev> = {};
  m.P.forEach((x) => {
    const c = catOf(x.p.catId) ?? { id: x.p.catId, name: "Other", tone: "gold" };
    const row = (byCat[c.id] ??= { id: c.id, name: c.name, tone: c.tone, units: 0, gross: 0, cost: 0, discounts: 0, refunds: 0, net: 0, tax: 0, margin: 0, color: "" });
    row.units += x.units;
    row.gross += x.revenue;
    row.cost += x.cost;
  });
  const cats = Object.values(byCat).sort((a, b) => b.gross - a.gross);
  const cg = cats.map((c) => c.gross);
  const cd = split(discounts, cg);
  const cr = split(refunds, cg);
  cats.forEach((c, i) => {
    c.discounts = cd[i];
    c.refunds = cr[i];
    c.net = c.gross - cd[i] - cr[i];
    c.tax = Math.round(c.net * gstOf(c.id));
    c.margin = pctOf(c.gross - c.cost, c.gross);
    c.color = TONE_HEX[c.tone] || PALETTE[0];
  });
  const tax = sum(cats, (c) => c.tax);
  const shipping = Math.round(m.orders * 0.55) * 49;
  const collected = net + tax + shipping;
  const pay = split(collected, [46, 31, 14, 6, 3]).map((v, i) => ({ label: ["UPI", "Cards", "Cash on delivery", "Wallets", "Net banking"][i], value: v, color: PALETTE[i] }));
  const keep = net / gross;
  return { m, gross, discounts, refunds, net, tax, shipping, collected, cats, pay, prevNet: m.prev.gross * keep * (1 - (0.003 - r() * 0.006)) };
}
export type Rev = ReturnType<typeof rev>;

export interface PeriodRow { label: string; short: string; orders: number; units: number; gross: number; discounts: number; refunds: number; net: number; aov: number }

/** Sales rows per day (or week on 90 days) with discounts/refunds spread so every column adds up to the totals. */
export function periodRows(rv: Rev): PeriodRow[] {
  const b = buckets(rv.m.days);
  const g = b.map((x) => x.gross);
  const d = split(rv.discounts, g);
  const f = split(rv.refunds, g);
  const u = split(rv.m.units, b.map((x) => x.orders));
  return b.map((x, i) => ({ label: x.to > x.date ? `${fmtDay(x.date)} – ${fmtDay(x.to)}` : dayLabel(x.date), short: x.label, orders: x.orders, units: u[i], gross: x.gross, discounts: d[i], refunds: f[i], net: x.gross - d[i] - f[i], aov: x.gross / Math.max(1, x.orders) }));
}

/* ---------------- product performance ---------------- */
export type PpRow = Biz["P"][number] & { margin: number };
export type PpSort = "revenue" | "units" | "margin" | "rating";
export const SORTS: Record<PpSort, [string, (a: PpRow, b: PpRow) => number]> = {
  revenue: ["Revenue", (a, b) => b.revenue - a.revenue],
  units: ["Units sold", (a, b) => b.units - a.units],
  margin: ["Margin", (a, b) => b.margin - a.margin],
  rating: ["Rating", (a, b) => b.p.rating - a.p.rating],
};
export const ppRows = (range: number, sort: PpSort): PpRow[] => biz(range).P.map((x) => ({ ...x, margin: pctOf(x.p.price - x.p.cost, x.p.price) })).sort(SORTS[sort][1]);

/* ---------------- customer analytics ---------------- */
export function cust(range: number) {
  const m = biz(range);
  const r = rng(range + 303);
  const b = buckets(m.days);
  const rs = 0.37 + r() * 0.04;
  const rows = b.map((x, i) => {
    const c = Math.round(x.orders * 0.81);
    const ret = Math.round(c * (rs + Math.sin(i * 1.9) * 0.025));
    return { label: x.label, total: c, returning: ret, fresh: c - ret };
  });
  const total = sum(rows, (x) => x.total);
  const returning = sum(rows, (x) => x.returning);
  const fresh = total - returning;
  return { m, rows, total, returning, fresh, repeat: pctOf(returning, total), clv: m.aov * 3.4, prevTotal: total / (1 + m.growth * 0.7), prevFresh: fresh / (1 + m.growth * 1.2), prevRepeat: pctOf(returning, total) - (0.4 + r() * 1.2) };
}

export interface Cohort { label: string; size: number; ret: (number | null)[] }
export function cohorts(): Cohort[] {
  const now = new Date();
  const r = rng(8080);
  const start = [412, 438, 396, 451, 469, 487];
  const base = [100, 34, 25, 20, 17, 15];
  return start.map((size, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const age = 5 - i;
    return { label: d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }), size, ret: base.map((b, k) => (k > age ? null : k === 0 ? 100 : Math.max(5, Math.round(b + (r() - 0.5) * 6 + i * 0.6)))) };
  });
}

export function cityRows(range: number) {
  const c = cust(range);
  const w = CITIES.map((_, i) => [26, 19, 17, 11, 7, 6, 5, 4, 3, 2, 2, 1][i]);
  const cs = split(c.total, w);
  return CITIES.map((city, i) => ({ city, customers: cs[i], revenue: cs[i] * c.m.aov * 1.9 })).sort((a, b) => b.customers - a.customers);
}

export interface TopCustomer { name: string; city: string; orders: number; spend: number; seg: [string, PillTone]; last: number }
export function topCustomers(range: number): TopCustomer[] {
  const r = rng(900);
  const c = cust(range);
  return NAMES.slice(0, 8)
    .map((n, i): TopCustomer => {
      const orders = Math.max(2, Math.round(((11 - i) * range) / 30 + r.int(0, 2)));
      const spend = orders * c.m.aov * (0.8 + r() * 0.5);
      return { name: n, city: CITIES[(i * 3) % CITIES.length], orders, spend, seg: i < 2 ? ["Champions", "success"] : i < 6 ? ["Loyal", "info"] : ["Promising", "warn"], last: 1 + r.int(0, 12) };
    })
    .sort((a, b) => b.spend - a.spend);
}

/* ---------------- inventory ---------------- */
export type InvState = "out" | "low" | "dead" | "over" | "ok";
export type InvFilter = InvState | "all";
/** status → [chip key, label, sort order] */
export const INV: Record<InvState, [string, string, number]> = { out: ["out", "Out of stock", 0], low: ["low", "Low stock", 1], dead: ["archived", "Dead stock", 2], over: ["over", "Overstock", 3], ok: ["ok", "Healthy", 4] };

export interface InvRow { p: EnrichedProduct; sold: number; cover: number | null; st: InvState; total: number; value: number; retail: number; sellThrough: number }

export function inv(range: number) {
  const m = biz(range);
  const units = new Map(m.P.map((x) => [x.p.id, x.units]));
  const outs: Record<string, Record<string, number>> = {};
  skuItems().forEach((i) => {
    const o = (outs[i.product.id] ??= {});
    OUTLETS.forEach((x) => {
      o[x.id] = (o[x.id] || 0) + (i.outlets[x.id] || 0);
    });
  });
  const rows: InvRow[] = allProducts()
    .filter((p) => p.status !== "archived")
    .map((p) => {
      const sold = units.get(p.id) || 0;
      const daily = p.sold / 30;
      const cover = daily > 0 ? p.total / daily : null;
      const st: InvState = p.total <= 0 ? "out" : p.state === "low" ? "low" : p.sold === 0 ? "dead" : (cover ?? 0) > 150 ? "over" : "ok";
      return { p, sold, cover, st, total: p.total, value: p.total * p.cost, retail: p.total * p.price, sellThrough: pctOf(sold, sold + p.total) };
    });
  const outletUnits = OUTLETS.map((o, i) => ({ ...o, units: sum(rows, (r) => (outs[r.p.id] || {})[o.id] || 0), color: PALETTE[i] }));
  return { m, rows, outletUnits, value: sum(rows, (r) => r.value), retail: sum(rows, (r) => r.retail), unitsOnHand: sum(rows, (r) => r.total) };
}

export const invRows = (range: number, filter: InvFilter): InvRow[] =>
  inv(range).rows.filter((r) => filter === "all" || r.st === filter).sort((a, b) => INV[a.st][2] - INV[b.st][2] || (a.cover ?? 9e9) - (b.cover ?? 9e9));

/* ---------------- conversion ---------------- */
export const REASONS: [string, number][] = [["Unexpected shipping or tax cost", 31], ["Just browsing / comparing", 19], ["Payment failed or declined", 14], ["Forced account creation", 12], ["Delivery too slow", 10], ["Coupon not working", 8], ["Other", 6]];

export function conv(range: number) {
  const m = biz(range);
  const r = rng(range + 909);
  const S = m.sessions;
  const views = Math.round(S * (0.58 + r() * 0.02));
  const cart = Math.round(m.orders * (3.35 + r() * 0.1));
  const checkout = Math.round(m.orders * (1.52 + r() * 0.06));
  const pay = Math.round(m.orders * (1.13 + r() * 0.03));
  const steps = [{ label: "Sessions", value: S }, { label: "Viewed a product", value: views }, { label: "Added to cart", value: cart }, { label: "Started checkout", value: checkout }, { label: "Reached payment", value: pay }, { label: "Order placed", value: m.orders }];
  const b = buckets(m.days);
  const ses = split(S, b.map((x, i) => x.orders * (0.94 + ((i * 37) % 13) / 100)));
  return {
    m,
    S,
    steps,
    trend: b.map((x, i) => ({ label: x.label, rate: pctOf(x.orders, ses[i]) })),
    rate: pctOf(m.orders, S),
    atc: pctOf(cart, views),
    aband: pctOf(cart - m.orders, cart),
    co: pctOf(m.orders, checkout),
    abandoned: cart - m.orders,
    prevRate: pctOf(m.prev.orders, m.prevSessions),
    segs: [...segments(DEVICES, m).map((s) => ({ ...s, type: "Device" })), ...segments(SOURCES, m).map((s) => ({ ...s, type: "Source" }))],
  };
}
