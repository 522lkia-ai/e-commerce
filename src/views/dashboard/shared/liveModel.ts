import { allProducts } from "@/core/data/catalog";
import { CITIES, rng } from "@/core/data/mstore";
import { biz, HOUR_W, pageList, split, sum } from "./model";
import { money } from "@/utils/format";

export type EventKind = "view" | "cart" | "checkout" | "order";
export interface LiveEvent { ts: number; kind: EventKind; text: string; sub?: string }
export interface LiveOutlet { id: string; name: string; icon: string; orders: number; rev: number }
export interface LivePage { path: string; title: string; w: number; now?: number }

/** Mutable simulation state for the Live Store Activity page, ported from modules/pages/dashboard.js. */
export interface LiveState {
  n: number;
  r: ReturnType<typeof rng>;
  visitors: number;
  carts: number;
  hist: { t: number; v: number }[];
  feed: LiveEvent[];
  orderNo: number;
  ordersToday: number;
  revToday: number;
  aov: number;
  pages: LivePage[];
  outlets: LiveOutlet[];
}

export function createLive(): LiveState {
  const L: LiveState = { n: 0, r: rng(20260), visitors: 148, carts: 41, hist: [], feed: [], orderNo: 10481, ordersToday: 0, revToday: 0, aov: 2100, pages: [], outlets: [] };
  const m = biz(30);
  const now = Date.now();
  const d = new Date();
  const h = d.getHours() + d.getMinutes() / 60;
  const frac = HOUR_W.reduce((s, w, i) => s + w * Math.max(0, Math.min(1, h - i)), 0) / sum(HOUR_W);
  L.aov = m.aov;
  L.ordersToday = Math.round((m.orders / 30) * frac);
  L.revToday = Math.round(L.ordersToday * m.aov);
  L.outlets = m.channels.map((c) => ({ id: c.id, name: c.name, icon: c.icon, orders: Math.max(3, Math.round(((m.orders / 30) * c.share) / 14 * 1.6)), rev: Math.round((c.gross / 30) * 0.08) }));
  let v = 148;
  for (let i = 119; i >= 0; i--) {
    v = Math.max(100, Math.min(230, v + L.r.int(-5, 5)));
    L.hist.push({ t: now - i * 3000, v });
  }
  L.visitors = L.hist[L.hist.length - 1].v;
  L.pages = pageList().slice(0, 7).map((p) => ({ path: p[0], title: p[1], w: p[2] }));
  for (let i = 7; i >= 0; i--) L.feed.push(makeEvent(L, now - i * 17000));
  L.feed.reverse();
  return L;
}

export function makeEvent(L: LiveState, ts: number): LiveEvent {
  const r = L.r;
  const P = allProducts().filter((p) => p.sold > 0 && p.status === "active");
  const p = P[r.int(0, P.length - 1)];
  const city = r.pick(CITIES);
  const x = r();
  if (x < 0.45) return { ts, kind: "view", text: `Visitor from ${city} is viewing ${p.name}` };
  if (x < 0.72) {
    L.carts++;
    return { ts, kind: "cart", text: `${p.name} added to cart in ${city}` };
  }
  if (x < 0.85) return { ts, kind: "checkout", text: `Checkout started in ${city} · ${money(p.price)}` };
  const qty = r.int(1, 2);
  const o = L.outlets[r.int(0, 3)];
  L.ordersToday++;
  L.revToday += p.price * qty;
  o.orders++;
  o.rev += p.price * qty;
  L.carts = Math.max(8, L.carts - 1);
  return { ts, kind: "order", text: `Order ORD-${L.orderNo++} placed · ${money(p.price * qty)}`, sub: o.name };
}

/** Advances the simulation by one 3-second step. */
export function tickLive(L: LiveState): void {
  const r = L.r;
  const now = Date.now();
  L.visitors = Math.max(100, Math.min(230, L.visitors + r.int(-6, 7)));
  L.carts = Math.max(10, Math.min(90, L.carts + r.int(-2, 2)));
  L.hist.push({ t: now, v: L.visitors });
  if (L.hist.length > 240) L.hist.shift();
  for (let i = r.int(1, 3); i > 0; i--) L.feed.unshift(makeEvent(L, now - r.int(0, 2000)));
  L.feed.length = Math.min(L.feed.length, 40);
  L.n++;
}

/** Visitors per page right now, split from the live count with a little jitter. */
export function livePages(L: LiveState): (LivePage & { now: number })[] {
  const wts = L.pages.map((p) => p.w * (0.85 + L.r() * 0.3));
  const c = split(L.visitors, wts);
  return L.pages.map((p, i) => ({ ...p, now: c[i] })).sort((a, b) => b.now - a.now);
}
