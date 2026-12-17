/** Everything the Customer Details page works out about one customer (port of insightsOf, tierOf, eventsOf and trendOf). */
import { allProducts, db as cdb, type EnrichedProduct } from "@/core/data/catalog";
import { LIVE, PAY, customerStats, db, ordersOf, type Customer, type CustomerStats, type Feedback, type Invoice, type Order, type OrderLine, type Refund, type Txn } from "@/core/data/shop";
import { all_routes } from "@/routes/all_routes";
import { money } from "@/utils/format";
import { DAY } from "./common";

export type Tier = readonly [name: string, from: number, cls: string, icon: string];
export const TIERS: Tier[] = [["Bronze", 0, "bronze", "ti-medal"], ["Silver", 10000, "silver", "ti-medal-2"], ["Gold", 25000, "gold", "ti-trophy"], ["Platinum", 50000, "platinum", "ti-diamond"]];
export interface TierInfo { cur: Tier; next: Tier | undefined; pct: number; left: number }
export function tierOf(spent: number): TierInfo {
  let i = 0;
  TIERS.forEach((t, k) => { if (spent >= t[1]) i = k; });
  const cur = TIERS[i], next = TIERS[i + 1];
  return { cur, next, pct: next ? Math.min(100, Math.round(((spent - cur[1]) / (next[1] - cur[1])) * 100)) : 100, left: next ? next[1] - spent : 0 };
}
/** What each loyalty tier unlocks (shown on the profile's Loyalty card). */
export const TIER_PERKS: Record<string, string[]> = {
  Bronze: ["1 point for every ₹100 spent", "Birthday coupon"],
  Silver: ["1.5 points for every ₹100", "Free shipping over ₹999", "Birthday coupon"],
  Gold: ["2 points for every ₹100", "Free shipping on every order", "Early access to sales"],
  Platinum: ["3 points for every ₹100", "Free express delivery", "Priority support", "Early access to sales"],
};
export const STATUS_LOOK: Record<string, [string, string]> = { delivered: ["Delivered", "sage"], shipped: ["Shipped", "sky"], processing: ["Processing", "gold"], new: ["New", "plum"], pending: ["Pending", "gold"], cancelled: ["Cancelled", "clay"], returned: ["Returned", "clay"] };
export const FEED_ICONS: Record<string, string> = { join: "ti-user-plus", order: "ti-shopping-cart-plus", delivered: "ti-circle-check", payment: "ti-credit-card", refund: "ti-receipt-refund", review: "ti-message-star", note: "ti-notes", offer: "ti-ticket", returned: "ti-arrow-back-up", wish: "ti-heart" };

export type Fav = OrderLine & { spend: number };
export interface CatMixRow { name: string; icon: string; tone: string; spend: number }
export interface Insights {
  st: CustomerStats; orders: Order[]; live: Order[]; returns: number; fb: Feedback[]; fbAvg: number; days: number; score: number;
  health: [string, string]; churn: [string, string]; weeks: { start: number; total: number }[]; favourites: Fav[]; catMix: CatMixRow[]; savings: number;
  recent30: number; wish: EnrichedProduct[]; invoices: Invoice[]; txns: Txn[]; refunds: Refund[]; bday: number | null; tier: TierInfo;
}

const T = (iso: string) => new Date(iso).getTime();

export function insightsOf(c: Customer): Insights {
  const st = customerStats(c.id), orders = ordersOf(c.id).sort((a, b) => T(b.createdAt) - T(a.createdAt));
  const live = orders.filter((o) => LIVE.includes(o.status)), returns = orders.filter((o) => o.status === "returned").length;
  const fb = db.feedback.filter((f) => f.customerId === c.id), fbAvg = fb.length ? fb.reduce((s, f) => s + f.rating, 0) / fb.length : 0;
  const days = st.last ? (Date.now() - T(st.last)) / DAY : 999;
  let score = days <= 14 ? 40 : days <= 30 ? 32 : days <= 60 ? 20 : days <= 120 ? 10 : 3;
  score += Math.min(30, st.live * 8) + Math.min(20, Math.round(st.spent / 2000)) + (fb.length ? (fbAvg >= 4 ? 10 : fbAvg >= 3 ? 5 : 0) : 5) - returns * 5;
  score = Math.max(5, Math.min(99, score));
  const health: [string, string] = score >= 80 ? ["Champion", "chip-up"] : score >= 60 ? ["Loyal", "chip-up"] : score >= 40 ? ["Promising", "chip-sky"] : score >= 25 ? ["At risk", "chip-gold"] : ["Dormant", "chip-down"];
  const churn: [string, string] = days < 30 ? ["Low", "chip-up"] : days < 90 ? ["Medium", "chip-gold"] : ["High", "chip-down"];
  // weekly spend, last 8 weeks
  const weeks = Array.from({ length: 8 }, (_, k) => {
    const end = Date.now() - (7 - k) * 7 * DAY, start = end - 7 * DAY;
    return { start, total: live.filter((o) => { const t = T(o.createdAt); return t > start && t <= end; }).reduce((s, o) => s + o.total, 0) };
  });
  // favourite products and categories
  const prod = new Map<string, Fav>();
  live.forEach((o) => o.items.forEach((l) => { const p = prod.get(l.productId) || { ...l, qty: 0, spend: 0 }; p.qty += l.qty; p.spend += l.qty * l.price; prod.set(l.productId, p); }));
  const favourites = [...prod.values()].sort((a, b) => b.spend - a.spend);
  const cats = new Map<string, CatMixRow>();
  favourites.forEach((p) => {
    const cp = cdb.products.find((x) => x.id === p.productId), k = cp ? cdb.categories.find((z) => z.id === cp.catId) : null;
    if (!k) return;
    const e = cats.get(k.id) || { name: k.name, icon: k.icon, tone: k.tone, spend: 0 };
    e.spend += p.spend; cats.set(k.id, e);
  });
  const catMix = [...cats.values()].sort((a, b) => b.spend - a.spend);
  const savings = orders.filter((o) => o.coupon).reduce((s, o) => s + o.discount, 0);
  const prods = allProducts();
  const wish = c.wishlist.map((pid) => prods.find((p) => p.id === pid)).filter((p): p is EnrichedProduct => !!p);
  const invoices = db.invoices.filter((i) => i.customerId === c.id), txns = db.txns.filter((t) => t.customerId === c.id), refunds = db.refunds.filter((r) => r.customerId === c.id);
  const bday = c.dob ? (() => {
    const d = new Date(c.dob), n = new Date();
    let b = new Date(n.getFullYear(), d.getMonth(), d.getDate());
    if (b < new Date(n.getFullYear(), n.getMonth(), n.getDate())) b = new Date(n.getFullYear() + 1, d.getMonth(), d.getDate());
    return Math.round((b.getTime() - n.getTime()) / DAY);
  })() : null;
  const recent30 = orders.filter((o) => Date.now() - T(o.createdAt) < 30 * DAY).length;
  return { st, orders, live, returns, recent30, fb, fbAvg, days, score, health, churn, weeks, favourites, catMix, savings, wish, invoices, txns, refunds, bday, tier: tierOf(st.spent) };
}

export interface FeedEvent { type: string; label: string; note: string; at: string; href?: string }
export function eventsOf(c: Customer, x: Insights): FeedEvent[] {
  const ev: FeedEvent[] = [{ type: "join", label: "Became a customer", note: "Via " + c.source, at: c.joinedAt }];
  const od = (id: string) => `${all_routes.orderDetails}?id=${id}`;
  x.orders.forEach((o) => {
    ev.push({ type: "order", label: `Placed order #${o.id}`, note: `${money(o.total)} · ${o.items.reduce((s, l) => s + l.qty, 0)} items`, at: o.createdAt, href: od(o.id) });
    if (o.status === "delivered" && o.deliveredAt) ev.push({ type: "delivered", label: `Order #${o.id} delivered`, note: `${o.ship.address.city}`, at: o.deliveredAt, href: od(o.id) });
    if (o.status === "returned" && o.ret) ev.push({ type: "returned", label: `Returned order #${o.id}`, note: o.ret.reason, at: o.ret.at, href: od(o.id) });
  });
  x.txns.filter((t) => t.status === "success").forEach((t) => ev.push({ type: "payment", label: `Paid ${money(t.amount)}`, note: `${PAY[t.method]?.label || t.method} · ${t.id}`, at: t.at, href: `${all_routes.transactions}?q=${t.id}` }));
  x.refunds.forEach((r) => ev.push({ type: "refund", label: `Refund ${r.status === "processed" ? "issued" : "requested"}: ${money(r.amount)}`, note: r.reason, at: r.requestedAt, href: `${all_routes.refundManagement}?q=${r.id}` }));
  x.fb.forEach((f) => ev.push({ type: "review", label: `Left a ${f.rating}★ ${f.kind} review`, note: f.title, at: f.date }));
  c.notes.forEach((n) => ev.push({ type: "note", label: "Note added", note: n.text, at: n.at }));
  (c.offers || []).forEach((o) => ev.push({ type: "offer", label: `Offer ${o.code} sent`, note: "Via " + o.channel, at: o.at }));
  // wishlist saves carry no date, so they are spaced evenly between joining and today (keeps a new customer's feed full)
  const t0 = T(c.joinedAt), span = Math.max(0, Date.now() - t0);
  x.wish.forEach((p, k, all) => ev.push({ type: "wish", label: "Saved to wishlist", note: p.name, at: new Date(t0 + (span * 0.85 * (k + 1)) / (all.length + 1)).toISOString(), href: `${all_routes.productDetails}?id=${p.id}` }));
  return ev.sort((a, b) => T(b.at) - T(a.at));
}

export type Range = "w8" | "m6" | "all";
export const RANGES: [Range, string][] = [["w8", "8 weeks"], ["m6", "6 months"], ["all", "All time"]];
export interface Span { start: number; end: number; label: string; paid: number; open: number; lost: number; n: number }
export interface Trend { spans: Span[]; paid: number; open: number; lost: number; n: number; total: number }
/** Spending & orders: weeks, months or all time; paid, awaiting and cancelled amounts stacked in each bar. */
export function trendOf(c: Customer, x: Insights, range: Range): Trend {
  const now = new Date(), WEEK = 7 * DAY;
  let raw: { start: number; end: number; label: string }[];
  if (range === "w8") {
    raw = Array.from({ length: 8 }, (_, k) => { const end = now.getTime() - (7 - k) * WEEK; return { start: end - WEEK, end, label: new Date(end - WEEK).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) }; });
  } else {
    const joined = new Date(c.joinedAt), age = (now.getFullYear() - joined.getFullYear()) * 12 + now.getMonth() - joined.getMonth() + 1, n = range === "m6" ? 6 : Math.max(3, Math.min(12, age));
    raw = Array.from({ length: n }, (_, k) => {
      const s = new Date(now.getFullYear(), now.getMonth() - (n - 1 - k), 1), e = new Date(now.getFullYear(), now.getMonth() - (n - 1 - k) + 1, 1);
      return { start: s.getTime(), end: Math.min(e.getTime(), now.getTime() + 1), label: s.toLocaleDateString("en-IN", { month: "short" }) + (s.getMonth() === 0 || k === 0 ? " '" + String(s.getFullYear()).slice(2) : "") };
    });
  }
  const spans: Span[] = raw.map((b) => ({ ...b, paid: 0, open: 0, lost: 0, n: 0 }));
  x.orders.forEach((o) => {
    const at = T(o.createdAt), b = spans.find((s) => at > s.start && at <= s.end);
    if (!b) return;
    b.n++;
    if (LIVE.includes(o.status)) b.paid += o.total; else if (o.status === "cancelled" || o.status === "returned") b.lost += o.total; else b.open += o.total;
  });
  const sum = (k: "paid" | "open" | "lost" | "n") => spans.reduce((s, b) => s + b[k], 0);
  return { spans, paid: sum("paid"), open: sum("open"), lost: sum("lost"), n: sum("n"), total: sum("paid") + sum("open") + sum("lost") };
}

