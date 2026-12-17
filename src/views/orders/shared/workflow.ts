"use no memo";
/**
 * Orders workflow (port of ACTIONS + helpers from M_shop_orders).
 * accept -> pack -> ship (courier) -> deliver, with cancel / return / refund branches that update
 * payments, invoices and stock. Every list page and the details page share these actions.
 */
import { all_routes } from "@/routes/all_routes";
import { db as cdb, save as saveCatalog, variantsOf } from "@/core/data/catalog";
import { PAY, addTimeline, customer, markPaid, newAwb, newRefund, partner, pushTracking, setStatus, db, type Order, type OrderStatus } from "@/core/data/shop";
import type { ListApi, RowAction } from "@/components/shop";
import type { FieldOption } from "@/components/shop";
import { money } from "@/utils/format";

export const CANCEL_REASONS = ["Customer changed their mind", "Found a better price", "Delivery taking too long", "Wrong address or details", "Out of stock", "Payment not received", "Suspected fraud", "Other"];
export const RETURN_REASONS = ["Product not as described", "Defective or damaged", "Wrong item received", "Size or fit issue", "Changed my mind"];
export const sumQty = (o: Order): number => o.items.reduce((s, l) => s + l.qty, 0);
export const STAGE: Record<string, [string, string]> = { pack: ["To pack", "chip-gold"], packed: ["Packed", "chip-sky"], ready: ["Ready to ship", "chip-up"] };
export const SHIP_STATE: Record<string, string> = { "in-transit": "In transit", "out-for-delivery": "Out for delivery", delayed: "Delayed", delivered: "Delivered" };
export const label = (s: string): string => s[0].toUpperCase() + s.slice(1);

/** What an action needs from the page: the list api or the details page's equivalent. */
export type FlowApi = Pick<ListApi<Order>, "done" | "toast" | "confirm" | "form" | "refresh">;
export interface OrderAction extends Omit<RowAction<Order>, "when" | "run"> {
  when: (o: Order) => boolean;
  run: (o: Order, api: FlowApi) => void | Promise<void>;
}

/* ---------------- workflow helpers ---------------- */
function settleRefund(o: Order) {
  const now = new Date().toISOString();
  let r = db.refunds.find((x) => x.orderId === o.id && x.status !== "processed" && x.status !== "rejected");
  if (!r) r = newRefund(o, { reason: o.ret?.reason || o.cancel?.reason || "Refund", status: "processed", at: now });
  else { r.status = "processed"; r.processedAt = now; }
  o.payment.status = "refunded";
  const t = db.txns.find((x) => x.id === o.payment.txnId);
  if (t) t.status = "refunded";
  const inv = db.invoices.find((i) => i.orderId === o.id);
  if (inv) inv.status = o.status === "cancelled" ? "void" : "credited";
  addTimeline(o, "payment", "Refund processed", money(r.amount), now);
  return r;
}

/** Puts returned items back on the shelf: the Online Store outlet of the matching product / variant. */
function restock(o: Order) {
  o.items.forEach((l) => {
    const p = cdb.products.find((x) => x.id === l.productId);
    if (!p) return;
    const vs = variantsOf(p.id);
    const target = vs.length ? vs[0].outlets : (p.outlets = p.outlets || { main: 0, mall: 0, airport: 0, online: 0 });
    target.online = (target.online || 0) + l.qty;
  });
  saveCatalog();
  if (o.ret) o.ret.restocked = true;
  addTimeline(o, "returned", "Items restocked", "Added back to the Online Store outlet");
}

function suggestPartner(o: Order): string {
  if (o.ship.method === "sameday" || o.ship.address.city === "Bengaluru") return "dreamsfleet";
  return o.ship.method === "express" ? "bluedart" : "delhivery";
}

async function shipOrder(o: Order, api: FlowApi) {
  const cust = customer(o.customerId);
  const v = await api.form({
    title: `Ship #${o.id}`, sub: `${o.ship.address.name} · ${o.ship.address.city}, ${o.ship.address.state}`, icon: "ti-truck-delivery", submit: "Confirm shipment", submitIcon: "ti-truck-delivery",
    fields: [
      { id: "partnerId", label: "Courier partner", type: "select", required: true, options: (): FieldOption[] => db.partners.filter((p) => p.status === "active").map((p) => [p.id, `${p.name}${p.cod ? "" : " (no COD)"}`] as const) },
      { id: "awb", label: "AWB / tracking number", required: true, hint: "Generated for you, edit it if the courier gave a different one." },
      { id: "weight", label: "Parcel weight", type: "number", min: 0.1, suffix: "kg", required: true },
      { id: "method", label: "Service", type: "select", options: (): FieldOption[] => db.shipMethods.filter((m) => m.id !== "pickup").map((m) => [m.id, m.name] as const) },
    ],
    validate: (vals) => (vals.partnerId && o.payment.method === "cod" && !partner(String(vals.partnerId))?.cod ? { partnerId: "This courier does not handle cash on delivery." } : {}),
  }, { partnerId: suggestPartner(o), awb: newAwb(suggestPartner(o)), weight: o.weight, method: o.ship.method === "pickup" ? "standard" : o.ship.method });
  if (!v) return;
  const pid = String(v.partnerId);
  Object.assign(o.ship, { partnerId: pid, awb: String(v.awb).toUpperCase(), method: String(v.method) });
  o.weight = Number(v.weight);
  o.stage = "";
  const pn = partner(pid)?.name || "courier";
  setStatus(o, "shipped", `${pn} · AWB ${o.ship.awb}`);
  pushTracking(o, "picked", "Bengaluru warehouse", "Shipment picked up by " + pn);
  api.done(`#${o.id} shipped with ${pn}${cust ? " · " + cust.name + " notified" : ""}`);
}

export const ACTIONS: OrderAction[] = [
  { id: "accept", icon: "ti-check", label: "Accept", primary: true, when: (o) => o.status === "new", run: (o, api) => { setStatus(o, "processing", "Accepted by Admin"); api.done(`Order #${o.id} accepted`); } },
  {
    id: "verify", icon: "ti-phone-check", label: "Verify COD", primary: true, when: (o) => o.status === "pending" && o.payment.method === "cod",
    run: (o, api) => { setStatus(o, "processing", "Cash on delivery verified by phone"); api.done(`Order #${o.id} verified and sent to processing`); },
  },
  {
    id: "markpaid", icon: "ti-cash", label: "Mark paid", primary: true, when: (o) => (o.status === "pending" || o.status === "new") && o.payment.method !== "cod" && ["pending", "failed"].includes(o.payment.status),
    run: async (o, api) => {
      if (!(await api.confirm({ title: "Mark as paid?", message: `Record ${money(o.total)} received for #${o.id} via ${PAY[o.payment.method].label}.`, confirm: "Mark paid", tone: "warning", icon: "ti-cash" }))) return;
      markPaid(o);
      if (o.status === "pending") setStatus(o, "processing", "Payment confirmed");
      api.done(`Payment recorded for #${o.id}`);
    },
  },
  {
    id: "remind", icon: "ti-bell", label: "Send payment reminder", when: (o) => o.status === "pending" && o.payment.method !== "cod",
    run: (o, api) => { addTimeline(o, "pending", "Payment reminder sent", "SMS and email"); api.done(`Reminder sent to ${customer(o.customerId)?.name || "the customer"}`, "info"); },
  },
  {
    id: "pack", icon: "ti-package", label: "Mark packed", primary: true, when: (o) => o.status === "processing" && o.stage === "pack",
    run: (o, api) => { o.stage = "packed"; addTimeline(o, "processing", "Items packed", "Packing slip printed"); api.done(`#${o.id} packed`); },
  },
  {
    id: "ready", icon: "ti-box-seam", label: "Ready to ship", primary: true, when: (o) => o.status === "processing" && o.stage === "packed",
    run: (o, api) => { o.stage = "ready"; addTimeline(o, "processing", "Ready for pickup", "Waiting for the courier"); api.done(`#${o.id} is ready to ship`); },
  },
  { id: "ship", icon: "ti-truck-delivery", label: "Ship", primary: true, when: (o) => o.status === "processing" && o.stage === "ready", run: shipOrder },
  { id: "shipnow", icon: "ti-truck-delivery", label: "Ship now", when: (o) => o.status === "processing" && o.stage !== "ready", run: shipOrder },
  {
    id: "deliver", icon: "ti-circle-check", label: "Mark delivered", primary: true, when: (o) => o.status === "shipped",
    run: (o, api) => { setStatus(o, "delivered", "Delivered to " + o.ship.address.name); api.done(`#${o.id} marked delivered`); },
  },
  { id: "track", icon: "ti-map-pin", label: "Track shipment", when: (o) => !!o.ship.awb, href: (o) => `${all_routes.shipmentTracking}?order=${encodeURIComponent(o.id)}`, run: () => { /* link */ } },
  { id: "invoice", icon: "ti-file-invoice", label: "Invoice", when: (o) => !["new", "pending", "cancelled"].includes(o.status), href: (o) => `${all_routes.invoices}?q=${encodeURIComponent(o.id)}`, run: () => { /* link */ } },
  {
    id: "return", icon: "ti-arrow-back-up", label: "Create return", when: (o) => o.status === "delivered",
    run: async (o, api) => {
      const v = await api.form({
        title: `Return for #${o.id}`, sub: "Log the returned goods and decide what happens next.", icon: "ti-arrow-back-up", tone: "clay", submit: "Create return",
        fields: [
          { id: "reason", label: "Reason", type: "select", options: RETURN_REASONS, span: 2 },
          { id: "condition", label: "Condition of goods", type: "select", options: ["Unopened", "Good", "Used", "Damaged"] },
          { id: "refund", label: "Refund", type: "select", options: [["yes", "Refund the full amount"], ["no", "No refund (exchange or store credit)"]] },
          { id: "restock", label: "Restock the items", hint: "Adds them back to the Online Store outlet.", type: "switch" },
        ],
      }, { reason: RETURN_REASONS[0], condition: "Good", refund: "yes", restock: true });
      if (!v) return;
      const reason = String(v.reason);
      o.ret = { reason, at: new Date().toISOString(), condition: String(v.condition), restocked: false };
      setStatus(o, "returned", reason);
      if (v.restock) restock(o);
      if (v.refund === "yes") newRefund(o, { reason, status: "requested" });
      api.done(`Return logged for #${o.id}`, "info");
    },
  },
  {
    id: "restock", icon: "ti-building-warehouse", label: "Restock items", when: (o) => o.status === "returned" && !!o.ret && !o.ret.restocked && o.ret.condition !== "Damaged",
    run: (o, api) => { restock(o); api.done(`Items from #${o.id} added back to stock`); },
  },
  {
    id: "refund", icon: "ti-receipt-refund", label: "Refund", primary: true, when: (o) => (o.status === "returned" || o.status === "cancelled") && o.payment.status === "paid",
    run: async (o, api) => {
      if (!(await api.confirm({ title: "Process refund?", message: `${money(o.total)} goes back to the customer through ${PAY[o.payment.method].label}.`, confirm: "Refund", tone: "warning", icon: "ti-receipt-refund" }))) return;
      settleRefund(o);
      api.done(`${money(o.total)} refunded for #${o.id}`);
    },
  },
  {
    id: "reopen", icon: "ti-refresh", label: "Reopen", when: (o) => o.status === "cancelled" && o.payment.status !== "refunded",
    run: (o, api) => { o.cancel = null; if (o.payment.status === "void") o.payment.status = "pending"; setStatus(o, "new", "Order reopened"); api.done(`#${o.id} reopened`); },
  },
  {
    id: "cancel", icon: "ti-circle-x", label: "Cancel order", danger: true, when: (o) => ["new", "pending", "processing"].includes(o.status),
    run: async (o, api) => {
      const v = await api.form({
        title: `Cancel #${o.id}?`, sub: o.payment.status === "paid" ? "The customer has paid, so a refund is created automatically." : "No payment has been taken yet.", icon: "ti-circle-x", tone: "clay", danger: true, submit: "Cancel order", submitIcon: "ti-circle-x",
        fields: [{ id: "reason", label: "Reason", type: "select", options: CANCEL_REASONS, span: 2 }, { id: "note", label: "Note for the timeline", type: "textarea", rows: 2, span: 2 }],
      }, { reason: CANCEL_REASONS[0] });
      if (!v) return;
      o.cancel = { by: "store", reason: String(v.reason) };
      setStatus(o, "cancelled", v.reason + (v.note ? " · " + v.note : ""));
      api.done(`#${o.id} cancelled`, "danger");
    },
  },
];
export const byId = (id: string): OrderAction | undefined => ACTIONS.find((a) => a.id === id);
export const actionsFor = (o: Order): OrderAction[] => ACTIONS.filter((a) => a.when(o));

export const statusLabel = (s: OrderStatus): string => label(s);

/** Saves the internal note on an order. */
export function saveNote(o: Order, text: string): void { o.notes = text; }
