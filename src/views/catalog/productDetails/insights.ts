import { OUTLETS, allProducts, brand, cat, db, enrich, sub, variantsOf, type Product, type Review } from "@/core/data/catalog";
import type { ShopCustomer, ShopData, ShopLine, ShopOrder } from "./shop";

export const DAY = 864e5;
export const LIVE = ["processing", "shipped", "delivered"];
export const CHANNEL: Record<string, string> = { pos: "POS counter", online: "Website", app: "Mobile app" };
export const FEED_ICONS: Record<string, string> = { created: "ti-sparkles", edited: "ti-pencil", receive: "ti-truck-loading", sale: "ti-shopping-cart", adjust: "ti-adjustments", transfer: "ti-arrows-exchange", order: "ti-shopping-cart-plus", review: "ti-message-star" };
export const MOVE: Record<string, [string, string]> = { receive: ["chip-up", "Received"], sale: ["chip-sky", "Sale"], adjust: ["chip-gold", "Adjusted"], transfer: ["chip-muted", "Transfer"] };

export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const plainText = (html: string): string => String(html || "").replace(/<\/li>/gi, ". ").replace(/<\/(p|h\d|div)>/gi, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").replace(/\.\s*\./g, ".").trim();
export const firstPara = (html: string): string => { const m = /<p>([\s\S]*?)<\/p>/i.exec(String(html || "")); return plainText(m ? m[1] : html); };

/** A star distribution that matches the catalog's headline rating and review count (the catalog keeps only those two numbers). */
function spread(rating: number, total: number): number[] {
  const mean = (c: number) => { let s = 0, w = 0; for (let k = 1; k <= 5; k++) { const x = Math.exp(-((k - c) ** 2) / 1.4); s += k * x; w += x; } return s / w; };
  let lo = 1, hi = 9;
  for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (mean(mid) < rating) lo = mid; else hi = mid; }
  const ws = [5, 4, 3, 2, 1].map((k) => Math.exp(-((k - lo) ** 2) / 1.4)), sum = ws.reduce((a, b) => a + b, 0);
  const counts = ws.map((w) => Math.round((total * w) / sum));
  counts[0] += total - counts.reduce((a, b) => a + b, 0);
  return counts;
}

export interface Line { o: ShopOrder; l: ShopLine }
export interface Insights {
  e: ReturnType<typeof enrich>;
  vs: ReturnType<typeof variantsOf>;
  c: ReturnType<typeof cat>;
  s: ReturnType<typeof sub>;
  b: ReturnType<typeof brand>;
  outlets: { id: string; name: string; icon: string; qty: number }[];
  reviews: Review[];
  approved: Review[];
  score: number;
  count: number;
  dist: number[];
  lines: Line[];
  units: number;
  revenue: number;
  buyers: Map<string, { qty: number; spend: number; orders: number }>;
  byChannel: Record<string, number>;
  together: { p: Product; n: number }[];
  wishers: ShopCustomer[];
  moves: typeof db.movements;
  related: ReturnType<typeof allProducts>;
  popular: ReturnType<typeof allProducts>;
  rank: number;
  rate: number;
  net: number;
  gst: number;
  profit: number;
  margin: number;
  cover: number | null;
  total: number;
  state: string;
}

/** Everything we know about one product, from the catalog store and the shop data. */
export function insightsOf(p: Product, shop: ShopData, rev = 0): Insights {
  void rev; // change counter: the catalog db is mutated in place
  const vs = variantsOf(p.id), e = enrich(p), c = cat(p.catId), s = sub(p.subId), b = brand(p.brandId);
  const outlets = OUTLETS.map((o) => ({ ...o, qty: vs.length ? vs.reduce((t, v) => t + (v.outlets?.[o.id] || 0), 0) : p.outlets?.[o.id] || 0 }));
  const reviews = db.reviews.filter((r) => r.productId === p.id).sort((a, z) => new Date(z.date).getTime() - new Date(a.date).getTime());
  const approved = reviews.filter((r) => r.status === "approved");
  const avg = approved.length ? approved.reduce((t, r) => t + r.rating, 0) / approved.length : p.rating || 0;
  const score = p.reviews ? p.rating : avg, count = p.reviews || approved.length;
  const dist = p.reviews ? spread(p.rating, p.reviews) : [5, 4, 3, 2, 1].map((n) => approved.filter((r) => r.rating === n).length);
  const lines: Line[] = [];
  shop.orders.forEach((o) => o.items.forEach((l) => { if (l.productId === p.id) lines.push({ o, l }); }));
  lines.sort((a, z) => new Date(z.o.createdAt).getTime() - new Date(a.o.createdAt).getTime());
  const live = lines.filter((x) => LIVE.includes(x.o.status));
  const units = live.reduce((t, x) => t + x.l.qty, 0), revenue = live.reduce((t, x) => t + x.l.qty * x.l.price, 0);
  const buyers = new Map<string, { qty: number; spend: number; orders: number }>();
  lines.forEach((x) => { const k = x.o.customerId, r = buyers.get(k) || { qty: 0, spend: 0, orders: 0 }; r.qty += x.l.qty; r.spend += x.l.qty * x.l.price; r.orders++; buyers.set(k, r); });
  const byChannel: Record<string, number> = {};
  lines.forEach((x) => { byChannel[x.o.channel] = (byChannel[x.o.channel] || 0) + x.l.qty; });
  const co = new Map<string, number>();
  shop.orders.filter((o) => o.items.some((l) => l.productId === p.id)).forEach((o) => o.items.forEach((l) => { if (l.productId !== p.id) co.set(l.productId, (co.get(l.productId) || 0) + 1); }));
  const together = [...co.entries()].sort((a, z) => z[1] - a[1]).map(([pid, n]) => ({ p: db.products.find((x) => x.id === pid) as Product, n })).filter((x) => x.p).slice(0, 3);
  const wishers = shop.customers.filter((cu) => (cu.wishlist || []).includes(p.id));
  const skus = new Set([p.sku, ...vs.map((v) => v.sku)]);
  const moves = db.movements.filter((m) => skus.has(m.sku));
  const everyone = allProducts();
  const related = everyone.filter((x) => x.id !== p.id && x.catId === p.catId && x.status === "active").sort((a, z) => z.sold - a.sold).slice(0, 4);
  const popular = everyone.filter((x) => x.id !== p.id && x.status === "active").sort((a, z) => z.sold - a.sold).slice(0, 4);
  const rank = [...everyone].sort((a, z) => z.sold - a.sold).findIndex((x) => x.id === p.id) + 1;
  const rate = Number(String(p.taxClass || "gst-18").replace("gst-", "")) || 0, net = p.price / (1 + rate / 100), gst = p.price - net, profit = p.price - p.cost;
  const cover = p.sold ? Math.round(e.total / (p.sold / 30)) : null;
  return { e, vs, c, s, b, outlets, reviews, approved, score, count, dist, lines, units, revenue, buyers, byChannel, together, wishers, moves, related, popular, rank, rate, net, gst, profit, margin: p.price ? Math.round((profit / p.price) * 100) : 0, cover, total: e.total, state: e.state };
}

/* ---------------- sales buckets ---------------- */
export type Range = "w12" | "m6" | "all";
export const RANGES: [Range, string][] = [["w12", "12 weeks"], ["m6", "6 months"], ["all", "12 months"]];
export interface Span { start: number; end: number; label: string; paid: number; open: number; lost: number; units: number; n: number }

export function bucketize(lines: Line[], rng: Range) {
  const now = new Date(), WEEK = 7 * DAY;
  let base: { start: number; end: number; label: string }[];
  if (rng === "w12") {
    base = Array.from({ length: 12 }, (_, k) => { const end = now.getTime() - (11 - k) * WEEK; return { start: end - WEEK, end, label: new Date(end - WEEK).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) }; });
  } else {
    const n = rng === "m6" ? 6 : 12;
    base = Array.from({ length: n }, (_, k) => {
      const s = new Date(now.getFullYear(), now.getMonth() - (n - 1 - k), 1), e = new Date(now.getFullYear(), now.getMonth() - (n - 1 - k) + 1, 1);
      return { start: s.getTime(), end: Math.min(e.getTime(), now.getTime() + 1), label: s.toLocaleDateString("en-IN", { month: "short" }) + (s.getMonth() === 0 || k === 0 ? " '" + String(s.getFullYear()).slice(2) : "") };
    });
  }
  const spans: Span[] = base.map((b) => ({ ...b, paid: 0, open: 0, lost: 0, units: 0, n: 0 }));
  lines.forEach(({ o, l }) => {
    const at = new Date(o.createdAt).getTime(), b = spans.find((s) => at > s.start && at <= s.end);
    if (!b) return;
    const v = l.qty * l.price;
    b.n++;
    if (LIVE.includes(o.status)) { b.paid += v; b.units += l.qty; } else if (o.status === "cancelled" || o.status === "returned") b.lost += v; else b.open += v;
  });
  const sum = (k: "paid" | "open" | "lost" | "units" | "n") => spans.reduce((s, b) => s + b[k], 0);
  return { spans, paid: sum("paid"), open: sum("open"), lost: sum("lost"), units: sum("units"), n: sum("n"), total: sum("paid") + sum("open") + sum("lost") };
}
