/* Dreams AI answers, ported from the template's assets/js/assistant.js (answer() and the reply builders).
   Loaded on demand by AiAssistant (dynamic import on idle or first open). Replies are worked out in the browser from
   the same demo data the pages use (catalog + shop stores), so every figure matches what the admin sees elsewhere.
   To plug in a real model, replace answer() with a call to your backend and keep the Reply shape for the rich cards.
   Replies are data (types.ts), never HTML, so user text and store values are always rendered escaped by React. */
import * as catalog from "@/core/data/catalog";
import * as shop from "@/core/data/shop";
import type { EnrichedProduct, Product } from "@/core/data/catalog";
import { all_routes } from "@/routes/all_routes";
import type { Chip, CtaData, Media, Pill, PillKind, Reply, Rich, RowData } from "./types";

const H = 36e5, D = 24 * H;

/* ---------------- formatting ---------------- */
export const money = (n: number): string => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");
const one = (v: number): string => String(Math.round(v * 10) / 10);
/** ₹1.2L / ₹48.5K style, Indian units. */
function short(n: number): string {
  n = Number(n) || 0;
  const a = Math.abs(n);
  if (a >= 1e7) return "₹" + one(n / 1e7) + "Cr";
  if (a >= 1e5) return "₹" + one(n / 1e5) + "L";
  if (a >= 1e3) return "₹" + one(n / 1e3) + "K";
  return money(n);
}
const num = (n: number): string => Math.round(Number(n) || 0).toLocaleString("en-IN");
const plural = (n: number, word: string, many?: string): string => num(n) + " " + (n === 1 ? word : many || word + "s");
const change = (now: number, before: number): number | null => (before ? Math.round(((now - before) / before) * 100) : null);
function ago(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  if (s < 86400 * 7) return Math.floor(s / 86400) + "d ago";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
export const clock = (): string => new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/* ---------------- building blocks ---------------- */
const b = (text: string) => ({ b: text });
const cta = (href: string, label: string, icon = "ti-arrow-right"): CtaData => ({ href, label, icon });
const pill = (kind: PillKind, text: string): Pill => ({ kind, text });
const thumb = (src: string, { round = false, icon = "ti-package", tone = "gold" }: { round?: boolean; icon?: string; tone?: string } = {}): Media => ({ src, round, icon, tone });
const q = (path: string, key: string, value: string) => `${path}?${key}=${encodeURIComponent(value)}`;

const ORDER_LABEL: Record<string, string> = { new: "New", pending: "Pending payment", processing: "Being packed", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", returned: "Returned" };
const ORDER_PILL: Record<string, PillKind> = { new: "info", pending: "low", processing: "info", shipped: "ok", delivered: "ok", cancelled: "out", returned: "out" };
const SHIP_LABEL: Record<string, string> = { "in-transit": "in transit", "out-for-delivery": "out for delivery", delayed: "delayed", delivered: "delivered" };

export const ASK = {
  sales: ["Sales this week", "How are sales this week?"],
  stock: ["Low stock", "Which products are low on stock?"],
  orders: ["Orders to ship", "Which orders need attention?"],
  top: ["Best sellers", "What are my best selling products?"],
  customers: ["Top customers", "Who are my top customers?"],
} satisfies Record<string, Chip>;

/* words that never pick out a product on their own */
const STOP = new Set(("what which where when have does show tell about many much more most left stock price sales sold units unit level levels "
  + "items item product products this that week today with from your there their them they these those status order orders store sell "
  + "selling inventory need needs give list want could would should please check know right next last every some been being will").split(" "));

const lead = (...r: Rich): Reply["blocks"][number] => ({ t: "lead", r });

/* ---------------- answers ---------------- */
export function answer(question: string): Reply {
  const t = question.toLowerCase();
  const words = t.replace(/[^a-z0-9#\s-]/g, " ").split(/\s+/).filter(Boolean);
  const has = (re: RegExp) => re.test(t);
  const id = question.match(/(?:#\s*|\bord(?:er)?[-\s#]*)(\d{4})\b/i);
  if (id) return orderReply("ORD-" + id[1]);
  if (words.length <= 4 && has(/^(hi|hello|hey|hola|namaste|yo)\b|good (morning|afternoon|evening)/)) return helloReply("Hello! ");
  if (words.length <= 5 && has(/\b(thanks?|thank you|thx|great|awesome|perfect|nice|cool)\b/)) return { rich: false, blocks: [lead("Anytime. Ask whenever you need a quick read on the store.")], chips: [ASK.sales, ASK.orders] };
  if (has(/\b(help|what can you|who are you|how do you work)\b/)) return helloReply("");
  if (has(/\b(top|best|popular|trending|most sold|best-?sell\w*)\b/) && !has(/\b(customers?|buyers?|clients?)\b/)) return topProducts();
  const product = findProduct(words);
  if (product) return productReply(product);
  if (has(/\b(stock|inventory|reorder|restock|replenish|out of|low|running out)\b/)) return lowStock();
  if (has(/\b(customers?|buyers?|clients?|vip|loyal|shoppers?)\b/)) return topCustomers();
  if (has(/\b(orders?|ship\w*|pending|dispatch\w*|fulfil\w*|deliver\w*|processing|pack\w*|attention|waiting)\b/)) return ordersReply();
  if (has(/\b(sales?|revenue|earn\w*|income|turnover|summary|week|today|perform\w*|doing|business|aov|profit)\b/)) return salesReply();
  return fallback();
}

/** Reply used when answer() throws. */
export const errorReply = (): Reply => ({ blocks: [lead("Sorry, I couldn't read the store data just now. Please try again in a moment.")], chips: [ASK.sales, ASK.orders] });

function findProduct(words: string[]): Product | null {
  const stem = (w: string) => w.replace(/(es|s)$/, "");
  const asked = new Set(words.filter((w) => w.length >= 4 && !STOP.has(w)).map(stem));
  if (!asked.size) return null;
  let best: Product | null = null, score = 0;
  for (const p of catalog.db.products) {
    const s = p.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4).reduce((n, w) => n + (asked.has(stem(w)) ? 1 : 0), 0);
    if (s > score || (s === score && s && best && p.sold > best.sold)) { best = p; score = s; }
  }
  return score ? best : null;
}

function latestOrderNo(): string {
  try { return shop.db.orders.reduce((m, o) => (o.createdAt > m.createdAt ? o : m)).id; } catch { return "ORD-1062"; }
}

function helloReply(prefix: string): Reply {
  return {
    blocks: [
      lead(`${prefix}I'm `, b("Dreams AI"), ". I can summarise sales, flag low stock, list the orders that need you and look up any product or order number."),
      { t: "help", items: [
        { icon: "ti-chart-line", text: "\"How are sales this week?\"" },
        { icon: "ti-package", text: "\"How many earbuds are left?\"" },
        { icon: "ti-receipt", text: `"Where is order #${latestOrderNo()}?"` },
      ] },
    ],
    chips: [ASK.sales, ASK.stock, ASK.orders, ASK.top],
  };
}

function fallback(): Reply {
  return {
    rich: false,
    blocks: [lead("I'm not sure about that one yet. I'm best at ", b("sales"), ", ", b("stock"), ", ", b("orders"), ", ", b("products"), " and ", b("customers"), ". You can also type an order number like ", b("#" + latestOrderNo()), ".")],
    chips: [ASK.sales, ASK.stock, ASK.orders],
  };
}

/* ---- sales: last 7 days against the 7 before ---- */
function salesReply(): Reply {
  const all = shop.db.orders;
  if (!all.length) return { blocks: [lead("There are no orders yet, so there is nothing to report.")], chips: [ASK.stock] };
  const latest = Math.max(...all.map((o) => +new Date(o.createdAt)));
  // older saved demo data: measure the last week that has orders, so the summary never comes back empty
  const end = Date.now() - latest > 7 * D ? latest : Date.now();
  const sod = (ts: number) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return +d; };
  const d0 = sod(end) - 6 * D;
  const days = Array.from({ length: 7 }, (_, k) => ({ t: d0 + k * D, rev: 0, n: 0 }));
  let prevRev = 0, prevN = 0;
  all.filter((o) => o.status !== "cancelled").forEach((o) => {
    const ts = +new Date(o.createdAt);
    if (ts >= d0 && ts < d0 + 7 * D) { const day = days[Math.floor((ts - d0) / D)]; day.rev += o.total; day.n++; }
    else if (ts >= d0 - 7 * D && ts < d0) { prevRev += o.total; prevN++; }
  });
  const rev = days.reduce((s, d) => s + d.rev, 0), n = days.reduce((s, d) => s + d.n, 0);
  const aov = n ? rev / n : 0, prevAov = prevN ? prevRev / prevN : 0;
  const dRev = change(rev, prevRev);
  const peak = days.reduce((m, d) => (d.rev > m.rev ? d : m), days[0]);
  const max = peak.rev || 1;
  const dayName = (ts: number, weekday: "long" | "narrow" = "long") => new Date(ts).toLocaleDateString("en-IN", { weekday });
  const trend: Rich = dRev === null ? [] : dRev >= 0 ? [", up ", b(dRev + "%"), " on the week before"] : [", down ", b(-dRev + "%"), " on the week before"];
  const peakText: Rich = peak.rev ? [" ", b(dayName(peak.t)), ` was the strongest day at ${short(peak.rev)}.`] : [];
  return {
    blocks: [
      lead("Revenue for the last 7 days is ", b(short(rev)), ` from ${plural(n, "order")}`, ...trend, ".", ...peakText),
      { t: "stats", items: [
        { label: "Revenue", value: short(rev), d: dRev },
        { label: "Orders", value: num(n), d: change(n, prevN) },
        { label: "Avg order", value: short(aov), d: change(aov, prevAov) },
      ] },
      { t: "bars", days: days.map((d) => ({
        title: `${dayName(d.t)}: ${money(d.rev)} · ${plural(d.n, "order")}`,
        h: Math.max(4, Math.round((d.rev / max) * 100)),
        label: dayName(d.t, "narrow"),
        peak: d === peak && !!d.rev,
      })) },
      { t: "cta", cta: cta(all_routes.salesReports, "Open sales report") },
    ],
    chips: [ASK.top, ASK.orders, ASK.customers],
  };
}

/* ---- stock that needs reordering ---- */
function lowStock(): Reply {
  // same rule as the Low / Out tabs on All Products: archived products don't count
  const list = catalog.allProducts().filter((p) => p.status !== "archived" && p.state !== "ok")
    .sort((a, c) => (a.state === c.state ? a.total / (a.reorder || 1) - c.total / (c.reorder || 1) : a.state === "out" ? -1 : 1));
  if (!list.length) return { rich: false, blocks: [lead("Stock looks healthy. Every product is above its reorder level, so nothing needs restocking right now.")], chips: [ASK.top, ASK.sales] };
  const out = list.filter((p) => p.state === "out").length, low = list.length - out;
  const parts: Rich = [];
  if (out) parts.push(b(plural(out, "product")), ` ${out === 1 ? "is" : "are"} out of stock`);
  if (out && low) parts.push(" and ");
  if (low) parts.push(b(plural(low, "product")), ` ${low === 1 ? "is" : "are"} running low`);
  // capitalise the first letter, as the template does
  const first = parts[0];
  if (typeof first === "object") parts[0] = b(first.b.charAt(0).toUpperCase() + first.b.slice(1));
  const rows: RowData[] = list.slice(0, 4).map((p) => ({
    href: q(all_routes.inventory, "q", p.sku),
    media: thumb(catalog.img(p.image), { icon: p.icon, tone: p.tone }),
    title: p.name,
    sub: `${num(p.total)} left · reorder at ${num(p.reorder)}`,
    end: p.state === "out" ? pill("out", "Out") : pill("low", "Low"),
  }));
  return {
    blocks: [
      lead(...parts, ". Restock these first:"),
      { t: "list", rows },
      ...(list.length > 4 ? [{ t: "more" as const, text: `+${list.length - 4} more on the Inventory page` }] : []),
      { t: "cta", cta: cta(all_routes.inventory, "Open inventory") },
    ],
    chips: [ASK.top, ASK.sales],
  };
}

/* ---- orders waiting on the store ---- */
function ordersReply(): Reply {
  const by = (st: string) => shop.db.orders.filter((o) => o.status === st);
  const nNew = by("new").length, nPend = by("pending").length, nProc = by("processing").length;
  const shipped = by("shipped"), late = shipped.filter((o) => o.shipState === "delayed").length;
  const waiting = nNew + nPend + nProc;
  const oldest = shop.db.orders.filter((o) => o.status === "new" || o.status === "pending").sort((a, c) => a.createdAt.localeCompare(c.createdAt)).slice(0, 3);
  const rows: RowData[] = oldest.map((o) => {
    const cu = shop.customer(o.customerId);
    const name = cu?.name || "Guest";
    return {
      href: q(all_routes.orderDetails, "id", o.id),
      media: thumb(catalog.img(cu?.avatar || catalog.avatarFor(name)), { round: true, icon: "ti-user" }),
      title: `#${o.id} · ${name}`,
      sub: `${ago(o.createdAt)} · ${ORDER_LABEL[o.status]}`,
      end: money(o.total),
    };
  });
  const lateNote: Rich = late ? [" ", b(plural(late, "shipment")), ` ${late === 1 ? "is" : "are"} delayed with the courier.`] : [];
  return {
    blocks: [
      waiting
        ? lead(b(plural(waiting, "order")), ` ${waiting === 1 ? "is" : "are"} waiting on you: ${num(nNew)} new, ${num(nPend)} awaiting payment and ${num(nProc)} being packed.`, ...lateNote)
        : lead("You're all caught up. No orders are waiting to be accepted or packed.", ...lateNote),
      { t: "tiles", items: [
        { href: all_routes.newOrders, icon: "ti-shopping-cart-plus", tone: "sky", n: num(nNew), label: "New" },
        { href: all_routes.pendingOrders, icon: "ti-clock", tone: "gold", n: num(nPend), label: "Pending" },
        { href: all_routes.processingOrders, icon: "ti-box", tone: "plum", n: num(nProc), label: "Packing" },
        { href: all_routes.shippedOrders, icon: "ti-truck-delivery", tone: "sage", n: num(shipped.length), label: "Shipped" },
      ] },
      ...(rows.length ? [{ t: "sub" as const, text: "Waiting longest" }, { t: "list" as const, rows }] : []),
      { t: "cta", cta: nNew ? cta(all_routes.newOrders, "Review new orders") : cta(all_routes.orders, "Open all orders") },
    ],
    chips: [ASK.stock, ASK.sales],
  };
}

/* ---- best sellers by revenue ---- */
function topProducts(): Reply {
  const list: EnrichedProduct[] = catalog.allProducts().filter((p) => p.status === "active").sort((a, c) => c.revenue - a.revenue).slice(0, 4);
  if (!list.length) return fallback();
  const top = list[0];
  return {
    blocks: [
      lead(b(top.name), " is your best seller, with ", b(short(top.revenue)), ` from ${plural(top.sold, "unit")}. The top 4 by revenue:`),
      { t: "list", rows: list.map((p, i) => ({
        href: q(all_routes.addProduct, "id", p.id),
        rank: i + 1,
        media: thumb(catalog.img(p.image), { icon: p.icon, tone: p.tone }),
        title: p.name,
        sub: `${num(p.sold)} sold · ${money(p.price)}`,
        end: short(p.revenue),
      })) },
      { t: "cta", cta: cta(all_routes.productPerformance, "View product performance") },
    ],
    chips: [ASK.stock, ASK.customers],
  };
}

/* ---- customers by lifetime spend ---- */
function topCustomers(): Reply {
  const list = shop.db.customers.filter((cu) => cu.status !== "blocked").map((cu) => ({ cu, st: shop.customerStats(cu.id) }))
    .filter((x) => x.st.spent > 0).sort((a, c) => c.st.spent - a.st.spent).slice(0, 4);
  if (!list.length) return fallback();
  const { cu, st } = list[0];
  return {
    blocks: [
      lead("Your top customer is ", b(cu.name), ", with ", b(short(st.spent)), ` across ${plural(st.live, "order")}. Your top 4 by lifetime spend:`),
      { t: "list", rows: list.map(({ cu: c, st: s }) => ({
        href: q(all_routes.customerDetails, "id", c.id),
        media: thumb(catalog.img(c.avatar || catalog.avatarFor(c.name)), { round: true, icon: "ti-user" }),
        title: c.name,
        sub: `${c.city || ""} · ${plural(s.live, "order")}`,
        end: short(s.spent),
      })) },
      { t: "cta", cta: cta(all_routes.customers, "View all customers") },
    ],
    chips: [ASK.top, ASK.sales],
  };
}

/* ---- one product: stock per outlet ---- */
function productReply(p: Product): Reply {
  const e = catalog.enrich(p);
  const vs = catalog.variantsOf(p.id);
  const at = (id: string) => (vs.length ? vs.reduce((n, v) => n + ((v.outlets && v.outlets[id]) || 0), 0) : (p.outlets && p.outlets[id]) || 0);
  const per = catalog.OUTLETS.map((o) => ({ o, n: at(o.id) }));
  const max = Math.max(1, ...per.map((x) => x.n));
  const state = e.state === "out" ? pill("out", "Out of stock") : e.state === "low" ? pill("low", "Low stock") : pill("ok", "In stock");
  const note: Rich = e.state === "out" ? [" It is ", b("out of stock"), ", so restock it soon."] : e.state === "low" ? [` That is below its reorder level of ${num(p.reorder)}.`] : [];
  return {
    blocks: [
      lead(b(p.name), " has ", b(plural(e.total, "unit")), ` in stock${vs.length ? ` across ${plural(vs.length, "variant")}` : ""}.`, ...note, ` It sells at ${money(p.price)} and has sold ${plural(p.sold, "unit")} so far.`),
      { t: "prod", media: thumb(catalog.img(p.image), { icon: p.icon, tone: p.tone }), name: p.name, meta: `${p.sku} · ${money(p.price)}`, pill: state },
      { t: "outlets", items: per.map(({ o, n }) => ({ icon: o.icon, name: o.name, n: num(n), w: Math.round((n / max) * 100) })) },
      { t: "ctas", items: [cta(q(all_routes.addProduct, "id", p.id), "Edit product", "ti-pencil"), cta(q(all_routes.inventory, "q", p.sku), "Adjust stock", "ti-adjustments")] },
    ],
    chips: [ASK.stock, ASK.top],
  };
}

/* ---- one order ---- */
function orderReply(id: string): Reply {
  const o = shop.order(id);
  if (!o) return { rich: false, blocks: [lead("I couldn't find order ", b("#" + id), ". Check the number, or search for it on the All Orders page."), { t: "cta", cta: cta(all_routes.orders, "Open all orders") }], chips: [ASK.orders] };
  const name = shop.customer(o.customerId)?.name || "Guest";
  const last = o.timeline[o.timeline.length - 1] || { label: "Order placed", at: o.createdAt };
  const label = ORDER_LABEL[o.status] || o.status;
  const ship = o.status === "shipped" && SHIP_LABEL[o.shipState] ? ` (${SHIP_LABEL[o.shipState]})` : "";
  return {
    blocks: [
      lead("Order ", b("#" + o.id), " from ", b(name), " is ", b(label.toLowerCase()), `${ship}. Last update: ${last.label.toLowerCase()}, ${ago(last.at)}.`),
      { t: "order", id: o.id, pill: pill(ORDER_PILL[o.status] || "info", label),
        rows: o.items.slice(0, 3).map((l) => ({
          media: thumb(catalog.img(l.image), { icon: l.icon, tone: l.tone }),
          title: l.name,
          sub: `${num(l.qty)} × ${money(l.price)}`,
          end: money(l.qty * l.price),
        })),
        more: o.items.length > 3 ? `+${o.items.length - 3} more items` : undefined,
        pay: o.payment.status === "paid" ? "paid" : o.payment.status,
        total: money(o.total) },
      { t: "cta", cta: cta(q(all_routes.orderDetails, "id", o.id), "Open order") },
    ],
    chips: [ASK.orders, ASK.sales],
  };
}
