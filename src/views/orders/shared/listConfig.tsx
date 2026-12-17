"use no memo";
/** Config shared by the eight order list pages (port of listConfig + PAGES_CFG). They differ in statuses, tabs and KPIs. */
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import Thumb from "@/components/ui/Thumb";
import type { Kpi } from "@/components/ui/KpiCards";
import {
  Avatar, ChannelTag, CustCell, CustLink, DefList, ItemThumbs, OrderChip, PartnerTag, PayChip, PayMethod, Section, Timeline, ORDER_ICONS, lastDays, methodName,
  type FormField, type FieldOption, type ListPageProps,
} from "@/components/shop";
import { db as cdb } from "@/core/data/catalog";
import {
  CHANNELS, LIVE, ORDER_STATUS, PAY, STORE, STATES, addTimeline, addressLine, customer, db, markPaid, nextSeq, partner, setStatus, shipMethod, type Order, type OrderStatus,
} from "@/core/data/shop";
import { ago, fmtDateTime, money, moneyShort, pct, plural } from "@/utils/format";
import { ACTIONS, SHIP_STATE, STAGE, actionsFor, label, sumQty } from "./workflow";

export type OrderListConfig = Omit<ListPageProps<Order>, "group" | "current" | "title" | "description" | "icon" | "heroActions">;

const HOUR = 36e5;
type TabDef = [string, string, (o: Order) => boolean];
interface PageCfg {
  key: string;
  statuses?: OrderStatus[];
  partnerFilter?: boolean;
  tabs: TabDef[];
  empty?: { icon: string; title: string; text: string };
  kpis: (all: Order[], trend: (rows: Order[], fn?: (o: Order) => number) => number[]) => Kpi[];
}
const money0 = (rows: Order[]) => rows.reduce((s, o) => s + o.total, 0);
const day = 864e5;

export const PAGES_CFG: Record<string, PageCfg> = {
  orders: {
    key: "all", tabs: ORDER_STATUS.map((s) => [s, label(s), (o: Order) => o.status === s] as TabDef),
    kpis: (all, trend) => {
      const live = all.filter((o) => LIVE.includes(o.status));
      return [
        { label: "Total orders", value: all.length, icon: "ti-shopping-cart", tone: "gold", delta: `${all.filter((o) => Date.now() - new Date(o.createdAt).getTime() < day).length} today`, deltaTone: "chip-sky", trend: trend(all), note: "Across every channel" },
        { label: "Revenue", text: moneyShort(money0(live)), icon: "ti-coins", tone: "sage", delta: plural(live.length, "order"), trend: trend(live, (o) => o.total), note: "Accepted, shipped and delivered" },
        { label: "Avg. order value", text: money(live.length ? money0(live) / live.length : 0), icon: "ti-receipt-2", tone: "sky", delta: `${pct(all.filter((o) => o.channel === "online" || o.channel === "app").length, all.length)}% online`, deltaTone: "chip-sky", trend: [1180, 1240, 1190, 1310, 1280, 1350, 1330], note: "Per accepted order" },
        { label: "Needs action", value: all.filter((o) => ["new", "pending"].includes(o.status)).length, icon: "ti-bell-ringing", tone: "clay", delta: `${all.filter((o) => o.status === "new").length} new`, deltaTone: "chip-down", trend: [3, 5, 4, 6, 5, 7, 8], note: "New and pending orders" },
      ];
    },
  },
  new: {
    key: "new", statuses: ["new"],
    tabs: [["prepaid", "Prepaid", (o) => o.payment.status === "paid"], ["cod", "Cash on delivery", (o) => o.payment.method === "cod"]],
    empty: { icon: "ti-inbox", title: "No new orders", text: "You are all caught up. New orders land here the moment a customer checks out." },
    kpis: (all, trend) => {
      const oldest = all.reduce((m, o) => Math.max(m, (Date.now() - new Date(o.createdAt).getTime()) / HOUR), 0);
      return [
        { label: "New orders", value: all.length, icon: "ti-shopping-cart-plus", tone: "sky", delta: "Waiting for you", deltaTone: "chip-sky", trend: trend(db.orders), note: "Accept to start fulfilment" },
        { label: "Order value", text: moneyShort(money0(all)), icon: "ti-coins", tone: "gold", trend: [8, 11, 9, 14, 12, 16, 15], note: "Awaiting acceptance" },
        { label: "Prepaid", value: pct(all.filter((o) => o.payment.status === "paid").length, all.length), suffix: "%", icon: "ti-credit-card", tone: "sage", delta: `${all.filter((o) => o.payment.method === "cod").length} COD`, deltaTone: "chip-gold", trend: [60, 70, 65, 80, 75, 70, 75], note: "Paid online already" },
        { label: "Longest wait", text: oldest < 1 ? "< 1 hr" : Math.round(oldest) + " hrs", icon: "ti-clock-hour-4", tone: "clay", delta: oldest > 12 ? "Accept soon" : "On track", deltaTone: oldest > 12 ? "chip-down" : "chip-up", trend: [2, 4, 3, 5, 4, 3, 4], note: "Since the oldest was placed" },
      ];
    },
  },
  pending: {
    key: "pending", statuses: ["pending"],
    tabs: [["unpaid", "Awaiting payment", (o) => o.payment.status === "pending" && o.payment.method !== "cod"], ["failed", "Payment failed", (o) => o.payment.status === "failed"], ["cod", "COD to verify", (o) => o.payment.method === "cod"]],
    empty: { icon: "ti-clock-check", title: "Nothing pending", text: "Orders waiting on payment or verification show up here." },
    kpis: (all, trend) => [
      { label: "Pending orders", value: all.length, icon: "ti-clock", tone: "gold", trend: trend(db.orders), note: "Cannot be fulfilled yet" },
      { label: "Value at stake", text: moneyShort(money0(all)), icon: "ti-coins", tone: "clay", trend: [6, 9, 8, 12, 10, 11, 13], note: "Revenue waiting on payment" },
      { label: "Payment failed", value: all.filter((o) => o.payment.status === "failed").length, icon: "ti-credit-card-off", tone: "plum", delta: "Send a reminder", deltaTone: "chip-down", trend: [1, 2, 1, 3, 2, 2, 3], note: "Declined or timed out" },
      { label: "COD to verify", value: all.filter((o) => o.payment.method === "cod").length, icon: "ti-phone-check", tone: "sky", trend: [2, 3, 2, 4, 3, 4, 3], note: "Confirm by phone before packing" },
    ],
  },
  processing: {
    key: "processing", statuses: ["processing"],
    tabs: [["pack", "To pack", (o) => o.stage === "pack"], ["packed", "Packed", (o) => o.stage === "packed"], ["ready", "Ready to ship", (o) => o.stage === "ready"]],
    empty: { icon: "ti-box-off", title: "Nothing to prepare", text: "Accepted orders appear here until they are shipped." },
    kpis: (all, trend) => [
      { label: "In processing", value: all.length, icon: "ti-box", tone: "plum", trend: trend(db.orders), note: "Accepted, not yet shipped" },
      { label: "To pack", value: all.filter((o) => o.stage === "pack").length, icon: "ti-package", tone: "gold", delta: "Start here", deltaTone: "chip-gold", trend: [4, 5, 3, 6, 4, 5, 4], note: "Pick and pack the items" },
      { label: "Ready to ship", value: all.filter((o) => o.stage === "ready").length, icon: "ti-box-seam", tone: "sage", delta: "Assign a courier", trend: [2, 3, 2, 4, 3, 2, 3], note: "Waiting for pickup" },
      { label: "Order value", text: moneyShort(money0(all)), icon: "ti-coins", tone: "sky", trend: [10, 12, 11, 15, 13, 14, 16], note: "Being prepared" },
    ],
  },
  shipped: {
    key: "shipped", statuses: ["shipped"], partnerFilter: true,
    tabs: [["transit", "In transit", (o) => o.shipState === "in-transit"], ["ofd", "Out for delivery", (o) => o.shipState === "out-for-delivery"], ["delayed", "Delayed", (o) => o.shipState === "delayed"]],
    empty: { icon: "ti-truck-off", title: "No shipments on the road", text: "Orders you ship appear here until they are delivered." },
    kpis: (all, trend) => [
      { label: "On the way", value: all.length, icon: "ti-truck-delivery", tone: "sky", trend: trend(db.orders), note: "Handed to a courier" },
      { label: "Out for delivery", value: all.filter((o) => o.shipState === "out-for-delivery").length, icon: "ti-motorbike", tone: "plum", delta: "Arriving today", deltaTone: "chip-sky", trend: [1, 2, 3, 2, 3, 2, 3], note: "With the delivery agent" },
      { label: "Delayed", value: all.filter((o) => o.shipState === "delayed").length, icon: "ti-alert-triangle", tone: "clay", delta: "Needs follow-up", deltaTone: "chip-down", trend: [0, 1, 1, 2, 1, 2, 3], note: "Failed attempt or hub hold" },
      { label: "Avg. days in transit", value: all.length ? all.reduce((s, o) => s + (Date.now() - new Date((o.timeline.find((e) => e.status === "shipped") || o.timeline[0]).at).getTime()) / day, 0) / all.length : 0, decimals: 1, icon: "ti-clock-hour-4", tone: "gold", trend: [2.8, 3.1, 2.9, 3.4, 3.2, 3.5, 3.3], note: "Since dispatch" },
    ],
  },
  delivered: {
    key: "delivered", statuses: ["delivered"],
    tabs: [["week", "Last 7 days", (o) => Date.now() - new Date(o.deliveredAt || o.updatedAt).getTime() < 7 * day], ["prepaid", "Prepaid", (o) => o.payment.method !== "cod"], ["cod", "Cash on delivery", (o) => o.payment.method === "cod"], ["pos", "Counter sales", (o) => o.channel === "pos"]],
    empty: { icon: "ti-package-off", title: "No delivered orders yet", text: "Completed orders appear here." },
    kpis: (all, trend) => {
      const dt = all.filter((o) => o.ship.awb && o.deliveredAt);
      return [
        { label: "Delivered", value: all.length, icon: "ti-circle-check", tone: "sage", delta: `${all.filter((o) => Date.now() - new Date(o.deliveredAt).getTime() < 7 * day).length} this week`, trend: trend(all), note: "Successfully completed" },
        { label: "Revenue", text: moneyShort(money0(all)), icon: "ti-coins", tone: "gold", delta: "+9.4%", deltaIcon: "ti-trending-up", trend: trend(all, (o) => o.total), note: "From delivered orders" },
        { label: "Avg. delivery time", value: dt.length ? dt.reduce((s, o) => s + (new Date(o.deliveredAt).getTime() - new Date(o.createdAt).getTime()) / day, 0) / dt.length : 0, decimals: 1, suffix: " days", icon: "ti-clock-check", tone: "sky", trend: [4.1, 3.9, 4, 3.7, 3.8, 3.6, 3.5], note: "Order placed to doorstep" },
        { label: "Counter sales", value: all.filter((o) => o.channel === "pos").length, icon: "ti-device-desktop", tone: "plum", delta: pct(all.filter((o) => o.channel === "pos").length, all.length) + "%", deltaTone: "chip-sky", trend: [3, 4, 3, 5, 4, 5, 6], note: "Handed over in store" },
      ];
    },
  },
  cancelled: {
    key: "cancelled", statuses: ["cancelled"],
    tabs: [["refunded", "Refunded", (o) => o.payment.status === "refunded"], ["unpaid", "Never paid", (o) => o.payment.status === "void"], ["customer", "By customer", (o) => o.cancel?.by === "customer"], ["store", "By store", (o) => o.cancel?.by === "store"]],
    empty: { icon: "ti-circle-check", title: "No cancellations", text: "Cancelled orders and their reasons appear here." },
    kpis: (all, trend) => [
      { label: "Cancelled", value: all.length, icon: "ti-circle-x", tone: "clay", delta: pct(all.length, db.orders.length) + "% of orders", deltaTone: "chip-down", trend: trend(all), note: "All time" },
      { label: "Revenue lost", text: moneyShort(money0(all)), icon: "ti-coins", tone: "gold", trend: trend(all, (o) => o.total), note: "Value of cancelled orders" },
      { label: "Refunded", text: moneyShort(money0(all.filter((o) => o.payment.status === "refunded"))), icon: "ti-receipt-refund", tone: "sage", delta: plural(all.filter((o) => o.payment.status === "refunded").length, "order"), trend: [2, 3, 2, 4, 3, 3, 4], note: "Returned to customers" },
      { label: "Cancelled by customer", value: pct(all.filter((o) => o.cancel?.by === "customer").length, all.length), suffix: "%", icon: "ti-user-x", tone: "plum", trend: [55, 60, 58, 62, 60, 61, 60], note: "The rest were store decisions" },
    ],
  },
  returned: {
    key: "returned", statuses: ["returned"],
    tabs: [["pending", "Refund pending", (o) => o.payment.status === "paid"], ["refunded", "Refunded", (o) => o.payment.status === "refunded"], ["restocked", "Restocked", (o) => !!o.ret?.restocked], ["norestock", "Not restocked", (o) => !!o.ret && !o.ret.restocked]],
    empty: { icon: "ti-arrow-back-up", title: "No returns", text: "Returned orders and their refunds appear here." },
    kpis: (all, trend) => [
      { label: "Returns", value: all.length, icon: "ti-arrow-back-up", tone: "clay", delta: pct(all.length, db.orders.filter((o) => o.status === "delivered" || o.status === "returned").length) + "% return rate", deltaTone: "chip-down", trend: trend(all), note: "Of delivered orders" },
      { label: "Refund value", text: moneyShort(money0(all)), icon: "ti-receipt-refund", tone: "gold", trend: trend(all, (o) => o.total), note: "Total of returned orders" },
      { label: "Refund pending", value: all.filter((o) => o.payment.status === "paid").length, icon: "ti-hourglass", tone: "plum", delta: "Needs approval", deltaTone: "chip-gold", trend: [1, 2, 1, 2, 3, 2, 2], note: "Goods back, money not yet" },
      { label: "Restocked", value: all.filter((o) => o.ret?.restocked).length, icon: "ti-building-warehouse", tone: "sage", trend: [1, 1, 2, 1, 2, 2, 2], note: "Back on the shelf" },
    ],
  },
};

/* ---------------- cells ---------------- */
function SubState({ o }: { o: Order }) {
  if (o.status === "processing" && o.stage && STAGE[o.stage]) return <p className="mt-1"><span className={`chip ${STAGE[o.stage][1]} !text-[10px]`}>{STAGE[o.stage][0]}</span></p>;
  if (o.status === "shipped" && o.shipState && SHIP_STATE[o.shipState]) return <p className={`mt-1 text-[11px] ${o.shipState === "delayed" ? "font-semibold text-danger" : "text-muted"}`}>{SHIP_STATE[o.shipState]}</p>;
  if (o.status === "cancelled" && o.cancel) return <p className="mt-1 max-w-[9rem] truncate text-[11px] text-muted" title={o.cancel.reason}>{o.cancel.reason}</p>;
  if (o.status === "returned" && o.ret) return <p className="mt-1 max-w-[9rem] truncate text-[11px] text-muted" title={o.ret.reason}>{o.ret.reason}</p>;
  return null;
}

/** Order lines list (drawer). */
export function LineList({ o }: { o: Order }) {
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line">
      {o.items.map((l, i) => (
        <li key={i} className="flex items-center gap-3 p-3">
          <Thumb image={l.image} icon={l.icon} tone={l.tone} size="2.6rem" />
          <div className="min-w-0 flex-1">
            <Link to={`${all_routes.productDetails}?id=${encodeURIComponent(l.productId)}`} className="block truncate text-[13px] font-bold text-ink hover:text-primary">{l.name}</Link>
            <p className="text-[11px] text-muted">{l.sku} · {l.qty} × {money(l.price)}</p>
          </div>
          <b className="text-[13px] tabular-nums">{money(l.qty * l.price)}</b>
        </li>
      ))}
    </ul>
  );
}

function createFields(r: Order | null): FormField[] {
  if (r) {
    return [
      { id: "name", label: "Recipient name", required: true, maxlength: 60 }, { id: "phone", label: "Phone", type: "tel", required: true },
      { id: "line", label: "Address", required: true, span: 2 }, { id: "city", label: "City", required: true },
      { id: "state", label: "State", type: "select", options: STATES }, { id: "pin", label: "Pin code", required: true, maxlength: 6 },
      { id: "notes", label: "Order note", type: "textarea", rows: 2 },
    ];
  }
  return [
    { id: "customerId", label: "Customer", type: "select", required: true, options: (): FieldOption[] => db.customers.filter((c) => c.status === "active").map((c) => [c.id, `${c.name} · ${c.city}`] as const) },
    { id: "productId", label: "Product", type: "select", required: true, options: (): FieldOption[] => cdb.products.filter((p) => p.status === "active").map((p) => [p.id, `${p.name} — ${money(p.price)}`] as const) },
    { id: "qty", label: "Quantity", type: "number", min: 1, max: 20, required: true },
    { id: "channel", label: "Channel", type: "select", options: Object.entries(CHANNELS).map(([k, v]) => [k, v[0]] as const) },
    { id: "method", label: "Payment", type: "select", options: Object.entries(PAY).filter(([k]) => k !== "giftcard").map(([k, v]) => [k, v.label] as const) },
    { id: "shipMethod", label: "Delivery", type: "select", options: (): FieldOption[] => db.shipMethods.filter((m) => m.status === "active" && m.id !== "sameday").map((m) => [m.id, m.name] as const) },
    { id: "notes", label: "Order note", type: "textarea", rows: 2 },
  ];
}

type V = Record<string, string | number | boolean | null>;
function createOrder(v: V): Order {
  const p = cdb.products.find((x) => x.id === v.productId)!;
  const c = customer(String(v.customerId))!;
  const qty = Number(v.qty);
  const now = new Date().toISOString();
  const channel = String(v.channel) as Order["channel"];
  const method = String(v.method) as Order["payment"]["method"];
  const pos = channel === "pos";
  const m = shipMethod(pos ? "pickup" : String(v.shipMethod)) || shipMethod("standard")!;
  const subtotal = p.price * qty;
  const shipFee = pos || (m.freeOver && subtotal >= m.freeOver) ? 0 : m.base;
  const total = subtotal + shipFee;
  const a = c.addresses[0];
  const o: Order = {
    id: "ORD-" + nextSeq("order"), customerId: c.id, items: [{ productId: p.id, name: p.name, sku: p.sku, qty, price: p.price, image: p.image, icon: p.icon, tone: p.tone }],
    subtotal, discount: 0, coupon: "", shipFee, tax: Math.round(subtotal * 18 / 118), total, status: "new", stage: "", shipState: "", channel, outlet: pos ? "main" : "online",
    weight: Math.round((0.35 * qty + 0.2) * 10) / 10, payment: { method, status: method === "cod" ? "pending" : "paid", txnId: "" },
    ship: { method: m.id, partnerId: "", awb: "", address: pos ? { name: c.name, phone: c.phone, line: "Collected in store", city: STORE.city, state: STORE.state, pin: STORE.pin } : { name: c.name, phone: c.phone, line: a.line, city: a.city, state: a.state, pin: a.pin }, zoneId: "" },
    createdAt: now, updatedAt: now, deliveredAt: "", timeline: [{ status: "new", label: "Order placed", at: now, note: `${CHANNELS[channel][0]} · ${PAY[method].label} · created by Admin` }], tracking: [], notes: String(v.notes || ""), cancel: null, ret: null, refundId: "",
  };
  db.orders.unshift(o);
  if (o.payment.status === "paid") markPaid(o);
  if (pos) setStatus(o, "delivered", "Collected in store");
  return o;
}

const EMPTY = { icon: "ti-shopping-cart-off", title: "No orders here", text: "Orders will show up as soon as customers check out." };

export function listConfig(pageKey: string): OrderListConfig {
  const page = PAGES_CFG[pageKey];
  const inScope = (o: Order) => !page.statuses || page.statuses.includes(o.status);
  const trend = (rows: Order[], fn: (o: Order) => number = () => 1) => lastDays(8, rows, (o) => o.createdAt, fn);
  return {
    pageKey: "orders-" + page.key, noun: "order", nouns: "orders", addLabel: "Create order", rows: () => db.orders.filter(inScope), tab: "all", empty: page.empty || EMPTY,
    search: (o) => { const c = customer(o.customerId); return [o.id, c?.name, c?.email, c?.phone, o.ship.awb, o.ship.address.city, o.items.map((l) => l.name).join(" ")].join(" "); },
    searchPlaceholder: "Search order, customer, AWB, product…",
    tabs: page.tabs, kpis: (all) => page.kpis(all, trend),
    filters: [
      { id: "customer", label: "Customer", all: "All customers", options: () => db.customers.map((c) => [c.id, c.name] as const) as unknown as [string, string][], test: (o, v) => o.customerId === v },
      { id: "method", label: "Payment method", all: "Any payment", options: () => Object.entries(PAY).map(([k, v]) => [k, v.label] as [string, string]), test: (o, v) => o.payment.method === v },
      { id: "channel", label: "Channel", all: "Any channel", options: () => Object.entries(CHANNELS).map(([k, v]) => [k, v[0]] as [string, string]), test: (o, v) => o.channel === v },
      ...(page.partnerFilter ? [{ id: "partner", label: "Courier", all: "Any courier", options: () => db.partners.map((p) => [p.id, p.name] as [string, string]), test: (o: Order, v: string) => o.ship.partnerId === v }] : []),
    ],
    sorts: {
      newest: ["Newest first", (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()], oldest: ["Oldest first", (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()],
      "total-desc": ["Total: high to low", (a, b) => b.total - a.total], "total-asc": ["Total: low to high", (a, b) => a.total - b.total],
    },
    columns: [
      { h: "Order", render: (o, api) => (<><button type="button" onClick={() => api.openDrawer(o.id)} className="text-[13px] font-bold text-ink hover:text-primary">#{o.id}</button><p className="text-[11px] text-muted">{ago(o.createdAt)}</p></>) },
      { h: "Customer", render: (o) => <CustCell c={customer(o.customerId)} sub={o.ship.address.city} /> },
      { h: "Items", render: (o) => <ItemThumbs items={o.items} /> },
      { h: "Total", cls: "num", render: (o) => (<><b className="text-[13px]">{money(o.total)}</b>{o.coupon ? <p className="text-[11px] text-muted">{o.coupon} −{money(o.discount)}</p> : null}</>) },
      { h: "Payment", render: (o) => (<><PayMethod method={o.payment.method} /><p className="mt-1"><PayChip o={o} /></p></>) },
      { h: "Status", render: (o) => (<><OrderChip o={o} /><SubState o={o} /></>) },
      { h: "Channel", render: (o) => <ChannelTag channel={o.channel} /> },
    ],
    minWidth: "60rem",
    detail: (o, api) => {
      const c = customer(o.customerId), a = o.ship.address;
      const acts = actionsFor(o).filter((x) => x.primary || x.id === "cancel");
      return {
        thumb: <span className="oc-ico tone-gold"><i className="ti ti-receipt" /></span>,
        title: "#" + o.id,
        sub: `${c ? c.name : "Guest"} · ${plural(sumQty(o), "item")} · ${money(o.total)}`,
        body: (
          <>
            <div className="flex flex-wrap items-center gap-2"><OrderChip o={o} /><PayChip o={o} /><span className="flex items-center gap-1 text-xs text-muted">{fmtDateTime(o.createdAt)} · <ChannelTag channel={o.channel} /></span></div>
            <Section title="Items">
              <LineList o={o} />
              <div className="mt-3 space-y-1.5 px-1">
                <div className="sumrow"><span>Subtotal</span><b>{money(o.subtotal)}</b></div>
                {o.discount ? <div className="sumrow"><span>Discount ({o.coupon})</span><b>−{money(o.discount)}</b></div> : null}
                <div className="sumrow"><span>Shipping</span><b>{o.shipFee ? money(o.shipFee) : "Free"}</b></div>
                <div className="sumrow"><span>GST included</span><b>{money(o.tax)}</b></div>
                <div className="sumrow is-total"><span>Total</span><b>{money(o.total)}</b></div>
              </div>
            </Section>
            <Section title="Customer">
              <div className="flex items-center gap-3 rounded-2xl border border-line p-3">
                {c && <Avatar c={c} size="2.8rem" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-bold">{c ? <CustLink c={c} /> : "Guest"}</p>
                  <p className="truncate text-[11px] text-muted">{c ? c.email + " · " + c.phone : ""}</p>
                </div>
              </div>
            </Section>
            <Section title="Delivery">
              <div className="addr"><b>{a.name}</b>{addressLine(a)}<br />{a.phone}</div>
              <div className="mt-3">
                <DefList rows={[["Method", methodName(o.ship.method)], !!o.ship.partnerId && ["Courier", <PartnerTag id={o.ship.partnerId} />], !!o.ship.awb && ["AWB", <span className="font-mono">{o.ship.awb}</span>], ["Payment", <PayMethod method={o.payment.method} />]]} />
              </div>
            </Section>
            {o.notes ? <Section title="Order note"><p className="rounded-2xl bg-surface-2 p-3 text-xs text-muted">{o.notes}</p></Section> : null}
            <Section title="History"><Timeline events={o.timeline} icons={ORDER_ICONS} /></Section>
          </>
        ),
        foot: (
          <>
            <Link to={`${all_routes.orderDetails}?id=${encodeURIComponent(o.id)}`} className="btn-soft"><i className="ti ti-external-link" />Full details</Link>
            <div className="flex flex-wrap items-center gap-2">
              {acts.map((x) => (
                <button key={x.id} type="button" className={x.danger ? "btn-soft !text-danger" : "btn-primary !rounded-xl !px-3 !py-2"} onClick={() => void api.run(x.id, o)}><i className={`ti ${x.icon}`} />{x.label}</button>
              ))}
            </div>
          </>
        ),
      };
    },
    actions: ACTIONS,
    form: {
      title: (r) => (r ? `Edit #${r.id}` : "Create order"), sub: (r) => (r ? "Update the delivery details or the order note." : "Add a manual order, for example a phone or counter sale."),
      icon: "ti-receipt", fields: createFields, add: "Create order", size: "lg",
      defaults: () => ({ qty: 1, channel: "pos", method: "cash", shipMethod: "standard", productId: cdb.products.find((p) => p.status === "active")?.id ?? "", customerId: (customer(new URLSearchParams(location.search).get("customer") || "") || db.customers.find((c) => c.status === "active"))?.id ?? "" }),
      toValues: (r) => ({ ...r.ship.address, notes: r.notes }),
      validate: (v, r) => (!r && customer(String(v.customerId))?.status === "blocked" ? { customerId: "This customer is blocked." } : {}),
      save: (v, r) => {
        if (r) { Object.assign(r.ship.address, { name: v.name, phone: v.phone, line: v.line, city: v.city, state: v.state, pin: v.pin }); r.notes = String(v.notes || ""); addTimeline(r, r.status, "Order details edited", "By Admin"); return `#${r.id} updated`; }
        const o = createOrder(v);
        return `Order #${o.id} created`;
      },
    },
    del: {
      when: (o) => o.status === "cancelled", title: (o) => `Delete #${o.id}?`, message: () => "The order and its transactions, refunds and invoice are removed for good.", confirm: "Delete order",
      run: (o) => {
        db.orders = db.orders.filter((x) => x.id !== o.id); db.txns = db.txns.filter((x) => x.orderId !== o.id); db.refunds = db.refunds.filter((x) => x.orderId !== o.id); db.invoices = db.invoices.filter((x) => x.orderId !== o.id);
        return `#${o.id} deleted`;
      },
    },
    bulk: [
      { id: "accept", label: "Accept", icon: "ti-check", run: (rows) => { const t = rows.filter((o) => o.status === "new"); t.forEach((o) => setStatus(o, "processing", "Accepted by Admin")); return t.length ? `${plural(t.length, "order")} accepted` : "Only new orders can be accepted"; } },
      { id: "deliver", label: "Delivered", icon: "ti-circle-check", run: (rows) => { const t = rows.filter((o) => o.status === "shipped"); t.forEach((o) => setStatus(o, "delivered", "Delivered")); return t.length ? `${plural(t.length, "order")} marked delivered` : "Only shipped orders can be marked delivered"; } },
      {
        id: "cancel", label: "Cancel", icon: "ti-circle-x", danger: true,
        confirm: (rows) => ({ title: `Cancel ${plural(rows.length, "order")}?`, message: "Orders that are already shipped or delivered are skipped. Paid orders are refunded.", confirm: "Cancel orders" }),
        run: (rows) => { const t = rows.filter((o) => ["new", "pending", "processing"].includes(o.status)); t.forEach((o) => { o.cancel = { by: "store", reason: "Cancelled in bulk by Admin" }; setStatus(o, "cancelled", "Cancelled in bulk"); }); return `${plural(t.length, "order")} cancelled`; },
      },
    ],
    csv: {
      file: `orders-${page.key}.csv`, head: ["Order", "Date", "Customer", "Email", "Items", "Subtotal", "Discount", "Shipping", "GST", "Total", "Payment method", "Payment status", "Status", "Channel", "Courier", "AWB"],
      row: (o) => { const c = customer(o.customerId); return [o.id, o.createdAt.slice(0, 10), c?.name, c?.email, sumQty(o), o.subtotal, o.discount, o.shipFee, o.tax, o.total, PAY[o.payment.method].label, o.payment.status, o.status, CHANNELS[o.channel][0], partner(o.ship.partnerId)?.name || "", o.ship.awb]; },
    },
  };
}
