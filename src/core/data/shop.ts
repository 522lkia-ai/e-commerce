/* Shop data store, shared by the Orders, Customers, Payments, Shipping and Marketing pages (typed port of shop/data.js).
   Seeds a realistic demo shop on first visit and keeps it in localStorage, so the modules connect: an order accepted on
   New Orders appears under Processing, a payment marked paid creates a transaction and an invoice, a shipment marked
   delivered updates the customer's lifetime spend, and so on. Products come from the catalog store (./catalog).
   Replace load()/save() with API calls to wire the template to a real backend.

   `db` is ONE plain, mutable object that pages edit in place and then persist with save() (or commit()).
   save() also bumps a revision counter and notifies subscribers, so React pages should read through
   `useShop()` (src/hooks/useShop.ts); that keeps them re-rendering after mutations, even under the React Compiler.

   Collections: shipMethods, zones, partners, customers, groups, orders, txns, refunds, invoices (this file)
                + the collections added by shopSeeds/* (paymentMethods, taxRates, payouts, charges, settings, coupons, ...). */
import { db as cdb, img, OUTLETS, outletName, type Tone } from "./catalog";
import { notify } from "@/core/ui/feedback";
import { seed as seedPayments } from "./shopSeeds/payments";
import { seed as seedShipping } from "./shopSeeds/shipping";
import { seed as seedMarketing } from "./shopSeeds/marketing";
import { seed as seedCustomers } from "./shopSeeds/customers";

/* ---------------- types ---------------- */
export type OrderStatus = "new" | "pending" | "processing" | "shipped" | "delivered" | "cancelled" | "returned";
export type PayMethodId = "upi" | "card" | "netbanking" | "wallet" | "cod" | "cash" | "giftcard";
export type ChannelId = "pos" | "online" | "app";
export type PayStatus = "paid" | "pending" | "failed" | "refunded" | "void" | "partial";
export type ShipState = "" | "in-transit" | "out-for-delivery" | "delayed" | "delivered";
export type TrackStatus = "picked" | "in-transit" | "out-for-delivery" | "delivered" | "exception" | "returned";
export type OrderStage = "" | "pack" | "packed" | "ready";
export type TxnStatus = "success" | "pending" | "failed" | "refunded";
export type RefundStatus = "requested" | "approved" | "processed" | "rejected";
export type InvoiceStatus = "paid" | "unpaid" | "overdue" | "void" | "credited";
export type FeedbackKind = "store" | "delivery" | "service" | "packaging";
export type SeqKind = "order" | "txn" | "refund" | "invoice" | "customer" | "coupon" | "misc";

export interface PayInfo { label: string; icon: string; gateway: string; fee: number }

export interface OrderLine { productId: string; name: string; sku: string; qty: number; price: number; image: string; icon: string; tone: string }
export interface TimelineEvent { status: string; label: string; at: string; note: string }
export interface TrackEvent { at: string; status: TrackStatus | string; loc: string; note: string }
export interface Address { name: string; phone: string; line: string; city: string; state: string; pin: string }
export interface Order {
  id: string;
  customerId: string;
  items: OrderLine[];
  subtotal: number;
  discount: number;
  coupon: string;
  shipFee: number;
  tax: number;
  total: number;
  status: OrderStatus;
  stage: OrderStage | string;
  shipState: ShipState | string;
  channel: ChannelId;
  outlet: string;
  weight: number;
  payment: { method: PayMethodId; status: PayStatus; txnId: string };
  ship: { method: string; partnerId: string; awb: string; address: Address; zoneId: string };
  createdAt: string;
  updatedAt: string;
  deliveredAt: string;
  timeline: TimelineEvent[];
  tracking: TrackEvent[];
  notes: string;
  cancel: { by: string; reason: string } | null;
  ret: { reason: string; at: string; condition: string; restocked: boolean } | null;
  refundId: string;
}
export interface CustomerAddress { id: string; label: string; line: string; city: string; state: string; pin: string; isDefault: boolean }
export interface CustomerNote { at: string; by: string; text: string }
export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  avatar: string;
  status: "active" | "blocked" | "inactive" | string;
  joinedAt: string;
  source: string;
  marketing: { email: boolean; sms: boolean };
  groups: string[];
  points: number;
  tags: string[];
  dob: string;
  addresses: CustomerAddress[];
  wishlist: string[];
  notes: CustomerNote[];
  offers?: { at: string; code: string; channel: string }[];
}
export interface Group {
  id: string; name: string; icon: string; tone: Tone | string; desc: string; discount: number; rule: string; minSpend: number; auto: boolean; status: string; createdAt: string;
}
export interface Txn {
  id: string; orderId: string; customerId: string; method: PayMethodId; gateway: string; amount: number; fee: number; status: TxnStatus; at: string; ref: string; detail: string;
}
export interface Refund {
  id: string; orderId: string; txnId: string; customerId: string; amount: number; reason: string; status: RefundStatus; method: string; requestedAt: string; processedAt: string | null; note: string;
}
export interface Invoice {
  id: string; orderId: string; customerId: string; amount: number; tax: number; issuedAt: string; dueAt: string; terms: string; status: InvoiceStatus;
}
export interface Partner {
  id: string; name: string; from: string; to: string; rating: number; onTime: number; avgDays: number; desc: string; rate: number; cod: boolean; status: string; contact: string; phone: string; createdAt: string;
}
export interface ShipMethod {
  id: string; name: string; icon: string; etaMin: number; etaMax: number; base: number; perKg: number; freeOver: number; cod: boolean; status: string; desc: string;
}
export interface Zone {
  id: string; name: string; states: string[]; pins: string; methods: string[]; etaAdd: number; cod: boolean; status: string;
}
export interface Feedback {
  id: string; customerId: string; orderId: string; kind: FeedbackKind; rating: number; title: string; body: string; tags: string[];
  status: "published" | "pending" | "hidden"; date: string; reply: { text: string; at: string } | null;
}
export interface WishlistOffer { id: string; productId: string; name: string; discount: number; message: string; count: number; at: string }
export interface PaymentMethod {
  id: PayMethodId; label: string; icon: string; gateway: string; enabled: boolean; feePct: number; feeFixed: number; minAmount: number; maxAmount: number; codLimit: number | null; order: number; desc: string; sandbox: boolean;
}
export interface TaxRate {
  id: string; name: string; rate: number; type: string; hsn: string; applies: string; inclusive: boolean; isDefault: boolean; status: string; createdAt: string;
}
export interface Payout {
  id: string; periodFrom: string; periodTo: string; gross: number; fees: number; refunds: number; net: number;
  status: "scheduled" | "processing" | "paid" | "failed"; utr: string; bank: string; expectedAt: string; paidAt: string; note: string;
}
export interface Charge { id: string; zoneId: string; methodId: string; base: number; perKg: number; freeOver: number; status: string }
export interface ShopSettings {
  ship?: { fuelPct: number; codFee: number; handling: number; roundUp: boolean; defaultWeight: number };
  [key: string]: unknown;
}
export interface Coupon {
  id: string; code: string; desc: string; type: "percent" | "flat" | "freeship"; value: number; minOrder: number; maxDiscount: number; limit: number; perCustomer: number; used: number;
  startsAt: string; endsAt: string; status: "active" | "paused" | "scheduled" | "expired"; appliesTo: "all" | "category" | "brand" | "product"; target: string; groups: string[]; createdAt: string;
}
export interface Discount {
  id: string; name: string; type: "percent" | "flat" | "bogo"; value: number; scope: "category" | "product" | "cart" | "brand"; target: string; startsAt: string; endsAt: string;
  status: "active" | "scheduled" | "ended" | "paused"; stackable: boolean; priority: number; usage: number; createdAt: string;
}
export interface FlashItem { productId: string; salePrice: number; qty: number; sold: number }
export interface FlashSale {
  id: string; name: string; startsAt: string; endsAt: string; status: "live" | "scheduled" | "ended" | "paused"; tone: string; banner: string; items: FlashItem[]; createdAt: string;
}
export interface Campaign {
  id: string; name: string; channel: "social" | "email" | "sms" | "ads" | "push"; objective: string; budget: number; spent: number; startsAt: string; endsAt: string;
  status: "live" | "ended" | "scheduled" | "paused" | "draft"; reach: number; clicks: number; conversions: number; revenue: number; audience: string; createdAt: string;
}
export interface GiftCard {
  id: string; code: string; amount: number; balance: number; issuedTo: string; recipientName: string; recipientEmail: string; message: string; issuedAt: string; expiresAt: string;
  status: "active" | "redeemed" | "expired" | "disabled"; channel: "pos" | "online"; createdAt: string;
}
export interface Affiliate {
  id: string; name: string; email: string; code: string; commissionPct: number; clicks: number; orders: number; sales: number; earned: number; paid: number;
  status: "active" | "suspended" | "pending"; joinedAt: string; payoutMethod: string; site: string; createdAt: string;
}
export interface EmailCampaign {
  id: string; name: string; subject: string; segment: string; status: "sent" | "scheduled" | "draft"; sendAt: string; sent: number; delivered: number; opens: number; clicks: number; unsubs: number; revenue: number; template: string; createdAt: string;
}

export interface ShopDb {
  v: number;
  seq: Record<SeqKind, number>;
  imgv?: number;
  fillv?: number;
  shipMethods: ShipMethod[];
  zones: Zone[];
  partners: Partner[];
  groups: Group[];
  customers: Customer[];
  orders: Order[];
  txns: Txn[];
  refunds: Refund[];
  invoices: Invoice[];
  feedback: Feedback[];
  wishlistOffers: WishlistOffer[];
  paymentMethods: PaymentMethod[];
  taxRates: TaxRate[];
  payouts: Payout[];
  charges: Charge[];
  settings: ShopSettings;
  coupons: Coupon[];
  discounts: Discount[];
  flashSales: FlashSale[];
  campaigns: Campaign[];
  giftCards: GiftCard[];
  affiliates: Affiliate[];
  emailCampaigns: EmailCampaign[];
}

/** Context handed to the seed modules. */
export interface SeedCtx {
  now: number;
  rng: () => number;
  pick: <T>(arr: readonly T[]) => T;
  int: (a: number, b: number) => number;
  pad: (n: number, w?: number) => string;
  D: number;
  H: number;
  PAY: Record<PayMethodId, PayInfo>;
}

/* ---------------- reference data ---------------- */
export const KEY = "dreams-pos:shop:v1";
/** The live data. Filled in place (by load()), so the helpers below can use it while the seed is still being built. */
export const db = {} as ShopDb;
export const H = 36e5;
export const D = 24 * H;
export const STORE = { name: "Dreams POS Store", city: "Bengaluru", state: "Karnataka", pin: "560001", gstin: "29ABCDE1234F1Z5" };

export const PAY: Record<PayMethodId, PayInfo> = {
  upi: { label: "UPI", icon: "ti-qrcode", gateway: "Razorpay UPI", fee: 0.004 },
  card: { label: "Card", icon: "ti-credit-card", gateway: "Razorpay Cards", fee: 0.02 },
  netbanking: { label: "Net banking", icon: "ti-building-bank", gateway: "Razorpay", fee: 0.018 },
  wallet: { label: "Wallet", icon: "ti-wallet", gateway: "Paytm Wallet", fee: 0.015 },
  cod: { label: "Cash on delivery", icon: "ti-cash", gateway: "Courier COD", fee: 0 },
  cash: { label: "Cash", icon: "ti-coin-rupee", gateway: "POS counter", fee: 0 },
  giftcard: { label: "Gift card", icon: "ti-gift", gateway: "Gift card", fee: 0 },
};
export const CHANNELS: Record<ChannelId, [label: string, icon: string]> = { pos: ["POS counter", "ti-device-desktop"], online: ["Website", "ti-world"], app: ["Mobile app", "ti-device-mobile"] };
export const ORDER_STATUS: OrderStatus[] = ["new", "pending", "processing", "shipped", "delivered", "cancelled", "returned"];
export const STATES = ["Andhra Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal"];

const SHIP_METHODS: [string, string, string, number, number, number, number, number, boolean, string, string][] = [
  ["standard", "Standard Delivery", "ti-truck", 4, 6, 60, 15, 999, true, "active", "Surface delivery across India."],
  ["express", "Express Delivery", "ti-rocket", 1, 3, 129, 25, 2499, true, "active", "Air-lifted to metros in 1–3 days."],
  ["sameday", "Same-day Delivery", "ti-bolt", 0, 0, 199, 0, 0, false, "active", "Within 25 km of the Downtown store. Order before 2 pm."],
  ["pickup", "Store Pickup", "ti-building-store", 0, 1, 0, 0, 0, false, "active", "Collect from any outlet, free of charge."],
  ["economy", "Economy Saver", "ti-leaf", 6, 9, 40, 10, 499, false, "inactive", "Slowest and cheapest. Paused during the festive season."],
];
const ZONES: [string, string, string[], string, string[], number, boolean, string][] = [
  ["z-local", "Local · Bengaluru", ["Karnataka"], "560001 – 560103", ["standard", "express", "sameday", "pickup"], 0, true, "active"],
  ["z-south", "South India", ["Karnataka", "Tamil Nadu", "Kerala", "Telangana", "Andhra Pradesh"], "All pin codes", ["standard", "express", "economy"], 0, true, "active"],
  ["z-west", "West India", ["Maharashtra", "Gujarat", "Goa", "Rajasthan"], "All pin codes", ["standard", "express", "economy"], 1, true, "active"],
  ["z-north", "North India", ["Delhi", "Haryana", "Punjab", "Uttar Pradesh", "Chandigarh", "Uttarakhand", "Himachal Pradesh"], "All pin codes", ["standard", "express", "economy"], 1, true, "active"],
  ["z-east", "Central & East", ["Madhya Pradesh", "West Bengal", "Odisha", "Bihar", "Jharkhand", "Chhattisgarh"], "All pin codes", ["standard", "express", "economy"], 2, true, "active"],
  ["z-ne", "North-East & Islands", ["Assam", "Meghalaya", "Manipur", "Jammu & Kashmir", "Andaman & Nicobar"], "Selected pin codes", ["standard"], 4, false, "inactive"],
];
// [id, name, from, to, rating, onTime %, avg days, services, rate / kg, cod, status, contact]
const PARTNERS: [string, string, string, string, number, number, number, string, number, boolean, string, string][] = [
  ["delhivery", "Delhivery", "#c0392b", "#f0806a", 4.5, 94, 3.4, "Surface and air · 18,000+ pin codes", 48, true, "active", "ops@delhivery.example"],
  ["bluedart", "Blue Dart", "#1f4e8c", "#4f86b5", 4.7, 97, 2.1, "Premium express and air cargo", 82, true, "active", "support@bluedart.example"],
  ["dtdc", "DTDC", "#b8860b", "#e8a93a", 4.1, 89, 4.2, "Surface and economy parcels", 41, true, "active", "care@dtdc.example"],
  ["ecom", "Ecom Express", "#6d4aa8", "#a78bfa", 4.2, 91, 3.8, "E-commerce focused, strong COD", 44, true, "active", "hello@ecomexpress.example"],
  ["shadowfax", "Shadowfax", "#3d7a55", "#6fd39a", 4.4, 95, 0.4, "Hyperlocal same-day delivery", 36, false, "active", "partners@shadowfax.example"],
  ["dreamsfleet", "Dreams Riders", "#0e8a9c", "#22b8cf", 4.8, 98, 0.3, "Own fleet for Downtown same-day orders", 0, false, "active", "fleet@dreamspos.example"],
  ["gati", "Gati", "#475569", "#94a3b8", 3.8, 84, 5.1, "Heavy and bulk freight", 29, false, "inactive", "sales@gati.example"],
];
const NAMES: [string, string, string, string][] = [
  ["Vikram Singh", "Mumbai", "Maharashtra", "avatar-02.jpg"], ["Meera Iyer", "Chennai", "Tamil Nadu", "avatar-03.jpg"], ["Ananya Rao", "Bengaluru", "Karnataka", "avatar-04.jpg"],
  ["Rohan Mehta", "Pune", "Maharashtra", "avatar-06.jpg"], ["Kavya Nair", "Kochi", "Kerala", "avatar-05.jpg"], ["Arjun Kapoor", "Delhi", "Delhi", "avatar-01.jpg"],
  ["Sneha Patel", "Ahmedabad", "Gujarat", "avatar-03.jpg"], ["Imran Sheikh", "Hyderabad", "Telangana", "avatar-02.jpg"], ["Divya Menon", "Thiruvananthapuram", "Kerala", "avatar-04.jpg"],
  ["Karthik Raj", "Coimbatore", "Tamil Nadu", "avatar-06.jpg"], ["Pooja Verma", "Jaipur", "Rajasthan", "avatar-05.jpg"], ["Aditya Joshi", "Nagpur", "Maharashtra", "avatar-01.jpg"],
  ["Neha Gupta", "Lucknow", "Uttar Pradesh", "avatar-03.jpg"], ["Sandeep Rao", "Mysuru", "Karnataka", "avatar-02.jpg"], ["Ishita Bansal", "Chandigarh", "Chandigarh", "avatar-04.jpg"],
  ["Rahul Desai", "Surat", "Gujarat", "avatar-06.jpg"], ["Tanvi Kulkarni", "Nashik", "Maharashtra", "avatar-05.jpg"], ["Faizal Khan", "Bhopal", "Madhya Pradesh", "avatar-01.jpg"],
  ["Lakshmi Narayan", "Madurai", "Tamil Nadu", "avatar-03.jpg"], ["Gaurav Malhotra", "Gurugram", "Haryana", "avatar-02.jpg"], ["Shreya Ghosh", "Kolkata", "West Bengal", "avatar-04.jpg"],
  ["Manish Tiwari", "Indore", "Madhya Pradesh", "avatar-06.jpg"], ["Aarti Pillai", "Thrissur", "Kerala", "avatar-05.jpg"], ["Deepak Chawla", "Amritsar", "Punjab", "avatar-01.jpg"],
];
const STREETS = ["12 MG Road", "48 Park Street", "7 Lake View Apartments", "203 Green Park Colony", "91 Sunrise Residency", "5 Temple Road", "36 Rose Garden Lane", "19 Station Road"];
const SOURCES = ["Website", "Walk-in", "Instagram", "Referral", "Google Ads", "Mobile app"];
const CANCEL_REASONS = ["Ordered by mistake", "Found a better price", "Delivery taking too long", "Wants to change the address", "Out of stock at dispatch"];
const RETURN_REASONS = ["Product not as described", "Defective or damaged", "Wrong item received", "Size or fit issue", "Changed my mind"];

function rngFrom(seed: number): () => number {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function slug(s: string): string { return String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }
export const zoneOfState = (state: string): Zone => db.zones.find((z) => z.id !== "z-local" && z.states.includes(state)) || db.zones[1];
const zoneOfStateSeed = zoneOfState;

/* ---------------- change notification ---------------- */
let revision = 0;
const listeners = new Set<() => void>();
/** Increases every time the store is saved or replaced. Use as a useSyncExternalStore snapshot. */
export function getRevision(): number { return revision; }
/** Listen for store changes (used by useShop). Returns the unsubscribe function. */
export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}
/** Bump the revision and wake subscribers without writing to storage. */
export function touch(): void {
  revision++;
  listeners.forEach((fn) => fn());
}

/* ---------------- record builders (used by the seed and at runtime) ---------------- */
export function nextSeq(kind: SeqKind): number { return db.seq[kind]++; }
export const pad = (n: number, w = 5): string => String(n).padStart(w, "0");

/** Appends an event to an order's timeline. */
export function addTimeline(o: Order, status: string, label: string, note = "", at: string = new Date().toISOString()): void {
  o.timeline.push({ status, label, at, note });
  o.updatedAt = at;
}
export function newTxn(o: Order, status: TxnStatus = "success", at: string = new Date().toISOString()): Txn {
  const p = PAY[o.payment.method] || PAY.cash;
  const t: Txn = {
    id: "TXN-" + (880000 + nextSeq("txn")), orderId: o.id, customerId: o.customerId, method: o.payment.method, gateway: p.gateway,
    amount: o.total, fee: status === "success" ? Math.round(o.total * p.fee * 100) / 100 : 0, status, at,
    ref: ["upi", "card", "netbanking", "wallet"].includes(o.payment.method) ? "pay_" + Math.random().toString(36).slice(2, 12) : "",
    detail: o.payment.method === "card" ? "Card ·· " + (1000 + Math.floor(Math.random() * 9000)) : o.payment.method === "upi" ? "UPI · " + slug(db.customers.find((c) => c.id === o.customerId)?.name || "guest").split("-")[0] + "@upi" : "",
  };
  db.txns.unshift(t);
  o.payment.txnId = t.id;
  return t;
}
export function newInvoice(o: Order, status: InvoiceStatus, at: string = new Date().toISOString()): Invoice {
  const cust = db.customers.find((c) => c.id === o.customerId);
  const corp = !!cust && cust.groups.includes("grp-corp");
  const inv: Invoice = {
    id: "INV-26-" + pad(1000 + nextSeq("invoice"), 4), orderId: o.id, customerId: o.customerId, amount: o.total, tax: o.tax, issuedAt: at,
    dueAt: new Date(new Date(at).getTime() + (corp ? 15 : 0) * D).toISOString(), terms: corp ? "Net 15" : "Due on receipt", status,
  };
  db.invoices.unshift(inv);
  return inv;
}
export interface NewRefundOpts { reason: string; status?: RefundStatus; amount?: number; at?: string; method?: string }
export function newRefund(o: Order, { reason, status = "requested", amount = o.total, at = new Date().toISOString(), method = "original" }: NewRefundOpts): Refund {
  const r: Refund = { id: "RF-" + (700 + nextSeq("refund")), orderId: o.id, txnId: o.payment.txnId || "", customerId: o.customerId, amount, reason, status, method, requestedAt: at, processedAt: status === "processed" ? at : null, note: "" };
  db.refunds.unshift(r);
  o.refundId = r.id;
  return r;
}

/** Payment received for an order: records the transaction and raises (or settles) its invoice. */
export function markPaid(o: Order, note = "Payment received"): void {
  const now = new Date().toISOString();
  o.payment.status = "paid";
  const t = db.txns.find((x) => x.orderId === o.id && x.status !== "success") || newTxn(o, "success", now);
  Object.assign(t, { status: "success", at: now, amount: o.total, fee: Math.round(o.total * (PAY[o.payment.method] || PAY.cash).fee * 100) / 100 });
  o.payment.txnId = t.id;
  const inv = db.invoices.find((i) => i.orderId === o.id);
  if (inv) inv.status = "paid"; else newInvoice(o, "paid", now);
  addTimeline(o, "payment", note, PAY[o.payment.method] ? PAY[o.payment.method].label : "", now);
}
/** Moves an order to a new status and keeps payments, invoices and customers in step. */
export function setStatus(o: Order, status: OrderStatus, note = "", extra: Partial<Order> = {}): void {
  const now = new Date().toISOString();
  const labels: Record<OrderStatus, string> = { new: "Order placed", pending: "Awaiting payment", processing: "Accepted · being prepared", shipped: "Shipped", delivered: "Delivered", cancelled: "Order cancelled", returned: "Return received" };
  o.status = status;
  Object.assign(o, extra);
  if (status === "processing") o.stage = o.stage || "pack";
  if (status === "delivered") {
    o.deliveredAt = now; o.shipState = "delivered";
    if (o.payment.method === "cod" && o.payment.status !== "paid") markPaid(o, "Cash collected on delivery");
    if (o.ship.awb) pushTracking(o, "delivered", o.ship.address.city, "Delivered to the customer");
  }
  if (status === "shipped") o.shipState = "in-transit";
  if (status === "cancelled") {
    const inv = db.invoices.find((i) => i.orderId === o.id);
    if (inv) inv.status = "void";
    if (o.payment.status === "paid") {
      o.payment.status = "refunded";
      if (!o.refundId) newRefund(o, { reason: (o.cancel && o.cancel.reason) || "Order cancelled", status: "processed", at: now });
    } else if (o.payment.status === "pending") o.payment.status = "void";
  }
  addTimeline(o, status, labels[status] || status, note, now);
}
export function pushTracking(o: Order, status: TrackStatus | string, loc: string, note: string, at: string = new Date().toISOString()): void {
  o.tracking = o.tracking || [];
  o.tracking.push({ at, status, loc, note });
}
export function newAwb(partnerId: string): string {
  const p = partner(partnerId);
  return (p ? p.id.slice(0, 3).toUpperCase() : "DRP") + String(Math.floor(1e9 + Math.random() * 9e9));
}

/* ---------------- seed ---------------- */
function buildSeed(): void {
  const now = Date.now();
  const rng = rngFrom(20260612);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
  const int = (a: number, b: number) => a + Math.floor(rng() * (b - a + 1));
  Object.assign(db, { v: 1, seq: { order: 1063, txn: 0, refund: 12, invoice: 0, customer: 2025, coupon: 100, misc: 1 } });

  db.shipMethods = SHIP_METHODS.map((m) => ({ id: m[0], name: m[1], icon: m[2], etaMin: m[3], etaMax: m[4], base: m[5], perKg: m[6], freeOver: m[7], cod: m[8], status: m[9], desc: m[10] }));
  db.zones = ZONES.map((z) => ({ id: z[0], name: z[1], states: z[2], pins: z[3], methods: z[4], etaAdd: z[5], cod: z[6], status: z[7] }));
  db.partners = PARTNERS.map((p, i) => ({ id: p[0], name: p[1], from: p[2], to: p[3], rating: p[4], onTime: p[5], avgDays: p[6], desc: p[7], rate: p[8], cod: p[9], status: p[10], contact: p[11], phone: "+91 80" + (4000 + i * 137) + " 0" + (100 + i * 11), createdAt: new Date(now - (420 - i * 40) * D).toISOString() }));

  db.groups = ([
    ["grp-vip", "VIP", "ti-crown", "gold", "Top spenders with priority support, early access and free express shipping.", 10, "Lifetime spend of ₹30,000 or more", 30000],
    ["grp-gold", "Loyalty Gold", "ti-medal", "sage", "Returning customers who earn double reward points.", 5, "Lifetime spend of ₹15,000 or more", 15000],
    ["grp-new", "New customers", "ti-sparkles", "sky", "Joined in the last 30 days. Welcome offers apply.", 5, "Joined within 30 days", 0],
    ["grp-wholesale", "Wholesale", "ti-packages", "clay", "Resellers buying in bulk at trade prices.", 15, "Added manually", 0],
    ["grp-corp", "Corporate", "ti-briefcase", "plum", "Business accounts invoiced on Net 15 terms.", 12, "Added manually", 0],
    ["grp-student", "Students", "ti-school", "sage", "Verified student discount on accessories and audio.", 8, "Added manually", 0],
  ] as [string, string, string, string, string, number, string, number][]).map((g, i): Group => ({ id: g[0], name: g[1], icon: g[2], tone: g[3], desc: g[4], discount: g[5], rule: g[6], minSpend: g[7], auto: g[7] > 0 || g[0] === "grp-new", status: "active", createdAt: new Date(now - (300 - i * 30) * D).toISOString() }));

  const products = cdb.products.filter((p) => p.status === "active");
  db.customers = NAMES.map((n, i): Customer => {
    const first = n[0].split(" ")[0].toLowerCase();
    const joinedDays = i >= 19 ? 4 + (i - 19) * 5 : 420 - i * 19;
    const name = n[0];
    const id = "C-" + (2001 + i);
    const email = `${first}.${n[0].split(" ").pop()!.toLowerCase()}@mail.example`;
    const phone = `+91 9${int(1000, 9999)} ${int(10000, 99999)}`;
    const source = pick(SOURCES);
    const marketing = { email: rng() < 0.8, sms: rng() < 0.5 };
    const groups: string[] = ([] as string[]).concat([7, 19].includes(i) ? ["grp-wholesale"] : [], [11, 19, 15].includes(i) ? ["grp-corp"] : [], [2, 16, 22].includes(i) ? ["grp-student"] : []);
    const points = int(40, 2400);
    const dob = `199${int(0, 9)}-${pad(int(1, 12), 2)}-${pad(int(1, 28), 2)}`;
    const home: CustomerAddress = { id: "a1", label: "Home", line: pick(STREETS), city: n[1], state: n[2], pin: String(int(110001, 695999)), isDefault: true };
    const addresses: CustomerAddress[] = [home].concat(rng() < 0.3 ? [{ id: "a2", label: "Office", line: pick(STREETS), city: n[1], state: n[2], pin: String(int(110001, 695999)), isDefault: false }] : []);
    const wishlist = Array.from({ length: int(0, 5) }, () => pick(cdb.products).id).filter((v, k, a) => a.indexOf(v) === k);
    return {
      id, name, email, phone, city: n[1], state: n[2], avatar: n[3], status: i === 23 ? "blocked" : "active", joinedAt: new Date(now - joinedDays * D).toISOString(), source,
      marketing, groups, points, tags: [], dob, addresses, wishlist,
      notes: i === 5 ? [{ at: new Date(now - 6 * D).toISOString(), by: "Admin", text: "Prefers calls before 6 pm. Gift wrap all orders." }] : [],
    };
  });
  db.customers[23].tags = ["Chargeback risk"];
  db.customers[7].tags = ["Reseller"]; db.customers[19].tags = ["Reseller"];

  /* ---- orders ---- */
  const N = 62;
  db.orders = [];
  for (let i = 0; i < N; i++) {
    const cust = db.customers[i < 8 ? (i * 3 + 1) % 19 : Math.floor(rng() * 23)];
    const j = i - 24;
    const status: OrderStatus = i < 4 ? "new" : i < 8 ? "pending" : i < 15 ? "processing" : i < 24 ? "shipped" : j % 8 === 3 ? "cancelled" : j % 9 === 5 ? "returned" : "delivered";
    const hoursAgo = i < 4 ? 0.3 + i * 1.3 : i < 24 ? 8 + (i - 4) * 5.8 + rng() * 2 : 120 + j * 14 + rng() * 6;
    const created = now - hoursAgo * H;
    const pos = status === "delivered" && rng() < 0.35;
    const channel: ChannelId = pos ? "pos" : rng() < 0.7 ? "online" : "app";
    const lines: OrderLine[] = [];
    const used = new Set<string>();
    for (let k = 0, n = 1 + (rng() < 0.45 ? 1 : 0) + (rng() < 0.15 ? 1 : 0); k < n; k++) {
      const p = pick(products);
      if (used.has(p.id)) continue;
      used.add(p.id);
      lines.push({ productId: p.id, name: p.name, sku: p.sku, qty: p.price < 1500 && rng() < 0.4 ? int(2, 3) : rng() < 0.18 ? 2 : 1, price: p.price, image: p.image, icon: p.icon, tone: p.tone });
    }
    const subtotal = lines.reduce((s, l) => s + l.qty * l.price, 0);
    const coupon = rng() < 0.18 ? "WELCOME10" : "";
    const discount = coupon ? Math.min(500, Math.round(subtotal * 0.1)) : 0;
    const weight = Math.round(lines.reduce((s, l) => s + l.qty * 0.35, 0) * 10) / 10 + 0.2;
    const methodId = pos ? "pickup" : subtotal - discount >= 2499 && rng() < 0.4 ? "express" : "standard";
    const shipFee = pos ? 0 : subtotal - discount >= (methodId === "express" ? 2499 : 999) ? 0 : methodId === "express" ? 129 : 60;
    const total = subtotal - discount + shipFee;
    const method: PayMethodId = pos ? pick<PayMethodId>(["cash", "card", "upi"]) : i === 4 || i === 5 ? "cod" : i === 6 ? "upi" : i === 7 ? "card" : pick<PayMethodId>(["upi", "upi", "card", "cod", "netbanking", "wallet"]);
    let pay: PayStatus = method === "cod" ? "pending" : "paid";
    if (i === 6) pay = "pending";
    if (i === 7) pay = "failed";
    if ((status === "processing" || status === "shipped") && method === "cod") pay = "pending";
    if (status === "delivered" || status === "returned") pay = "paid";
    if (status === "cancelled") pay = method === "cod" ? "void" : "refunded";
    if (status === "returned") pay = j % 9 === 5 && (j === 5 || j === 14) ? "refunded" : "paid";
    const addr: Address = pos
      ? { name: cust.name, phone: cust.phone, line: "Collected in store", city: STORE.city, state: STORE.state, pin: STORE.pin }
      : { name: cust.name, phone: cust.phone, line: cust.addresses[0].line, city: cust.city, state: cust.state, pin: cust.addresses[0].pin };
    const zone = zoneOfStateSeed(cust.state);
    const partnerId = pos ? "" : cust.city === "Bengaluru" ? "dreamsfleet" : methodId === "express" ? pick(["bluedart", "delhivery"]) : pick(["delhivery", "dtdc", "ecom", "ecom"]);
    const o: Order = {
      id: "ORD-" + (1001 + N - 1 - i), customerId: cust.id, items: lines, subtotal, discount, coupon, shipFee, tax: Math.round((total - shipFee) * 18 / 118), total,
      status, stage: "", shipState: "", channel, outlet: pos ? pick(["main", "mall", "airport"]) : "online", weight,
      payment: { method, status: pay, txnId: "" }, ship: { method: methodId, partnerId, awb: "", address: addr, zoneId: zone.id },
      createdAt: new Date(created).toISOString(), updatedAt: new Date(created).toISOString(), deliveredAt: "", timeline: [], tracking: [], notes: i === 1 ? "Please gift wrap and include a handwritten note." : "", cancel: null, ret: null, refundId: "",
    };
    const at = (h: number) => new Date(Math.min(now, created + h * H)).toISOString();
    o.timeline.push({ status: "new", label: "Order placed", at: o.createdAt, note: `${CHANNELS[channel][0]} · ${PAY[method].label}` });
    if (pay === "paid" || pay === "refunded") o.timeline.push({ status: "payment", label: "Payment received", at: at(0.03), note: PAY[method].label });
    if (status === "pending") o.timeline.push({ status: "pending", label: i === 7 ? "Payment failed" : "Awaiting payment", at: at(0.2), note: i === 7 ? "Card declined by the issuing bank" : i === 6 ? "UPI request sent to the customer" : "Cash on delivery needs verification" });
    const shipAt = created + (18 + rng() * 10) * H;
    if (["processing", "shipped", "delivered", "returned"].includes(status)) {
      o.timeline.push({ status: "processing", label: "Accepted · being prepared", at: at(1.2 + rng()), note: "Accepted by Admin" });
      o.stage = status === "processing" ? (["pack", "packed", "ready"] as const)[(i - 8) % 3] : "ready";
    }
    if (["shipped", "delivered", "returned"].includes(status)) {
      o.timeline.push({ status: "shipped", label: "Shipped", at: new Date(shipAt).toISOString(), note: pos ? "Handed over at the counter" : (partner0(partnerId) || { name: "" }).name });
      if (!pos) {
        const awb = partnerId.slice(0, 3).toUpperCase() + String(Math.floor(1e9 + rng() * 9e9));
        o.ship.awb = awb;
        const dest = o.ship.address.city;
        const ev = (h: number, st: TrackStatus, loc: string, note: string) => o.tracking.push({ at: new Date(Math.min(now, shipAt + h * H)).toISOString(), status: st, loc, note });
        ev(0, "picked", "Bengaluru warehouse", "Shipment picked up by " + (partner0(partnerId) || { name: "" }).name);
        ev(8, "in-transit", "Bengaluru hub", "Departed from the origin hub");
        if (partnerId !== "dreamsfleet") ev(26, "in-transit", dest + " hub", "Arrived at the destination hub");
        if (status === "shipped") {
          const st: ShipState = i % 3 === 0 ? "out-for-delivery" : i % 3 === 1 ? "delayed" : "in-transit";
          o.shipState = st;
          if (st === "out-for-delivery") ev(50, "out-for-delivery", dest, "Out for delivery with the courier");
          if (st === "delayed") ev(52, "exception", dest, "Delivery attempt failed. Customer unavailable, will retry");
        } else ev(40 + rng() * 30, "out-for-delivery", dest, "Out for delivery with the courier");
      }
    }
    if (status === "delivered" || status === "returned") {
      const delAt = shipAt + (pos ? 0 : 50 + rng() * 40) * H;
      o.deliveredAt = new Date(Math.min(now, delAt)).toISOString(); o.shipState = "delivered";
      o.timeline.push({ status: "delivered", label: "Delivered", at: o.deliveredAt, note: pos ? "Collected in store" : "Delivered to " + o.ship.address.name });
      if (!pos) o.tracking.push({ at: o.deliveredAt, status: "delivered", loc: o.ship.address.city, note: "Delivered to the customer" });
    }
    if (status === "cancelled") {
      o.cancel = { by: rng() < 0.6 ? "customer" : "store", reason: pick(CANCEL_REASONS) };
      o.timeline.push({ status: "cancelled", label: "Order cancelled", at: at(4 + rng() * 20), note: o.cancel.reason });
    }
    if (status === "returned") {
      const rAt = new Date(Math.min(now, new Date(o.deliveredAt).getTime() + (2 + rng() * 3) * D)).toISOString();
      o.ret = { reason: pick(RETURN_REASONS), at: rAt, condition: pick(["Unopened", "Good", "Used", "Damaged"]), restocked: j === 5 || j === 23 };
      o.timeline.push({ status: "returned", label: "Return received", at: rAt, note: o.ret.reason });
    }
    o.updatedAt = o.timeline[o.timeline.length - 1].at;
    db.orders.push(o);
  }

  /* ---- payments records derived from the orders ---- */
  db.txns = []; db.refunds = []; db.invoices = [];
  [...db.orders].reverse().forEach((o) => {
    const at = (o.timeline.find((e) => e.status === "payment") || o.timeline[0]).at;
    if (o.payment.status === "paid" || o.payment.status === "refunded") {
      const t = newTxn(o, o.payment.status === "refunded" ? "refunded" : "success", at);
      if (o.payment.status === "refunded") t.fee = Math.round(o.total * PAY[o.payment.method].fee * 100) / 100;
    } else if (o.payment.status === "failed") newTxn(o, "failed", at);
    else if (o.payment.status === "pending" && o.payment.method !== "cod") newTxn(o, "pending", at);
    if (o.status === "cancelled" && o.payment.status === "refunded") newRefund(o, { reason: o.cancel!.reason, status: "processed", at: o.updatedAt });
    if (o.status === "returned") newRefund(o, { reason: o.ret!.reason, status: o.payment.status === "refunded" ? "processed" : (o.id.endsWith("3") ? "approved" : "requested"), at: o.ret!.at });
    if (!["new", "pending", "cancelled"].includes(o.status)) {
      const issued = (o.timeline.find((e) => e.status === "processing") || o.timeline[0]).at;
      const cust = db.customers.find((c) => c.id === o.customerId)!;
      const corp = cust.groups.includes("grp-corp");
      const st: InvoiceStatus = o.status === "returned" ? "credited" : o.payment.status === "paid" ? "paid" : "unpaid";
      const inv = newInvoice(o, st, issued);
      if (st === "unpaid" && now - new Date(inv.dueAt).getTime() > 4 * D) inv.status = "overdue";
      if (corp && st === "paid" && rng() < 0.4) { inv.status = "unpaid"; }
    }
  });
  // a few extra receivables for corporate accounts
  db.invoices.filter((i) => i.terms === "Net 15" && i.status === "unpaid").forEach((i) => { if (now - new Date(i.dueAt).getTime() > 0) i.status = "overdue"; });

  /* ---- customers: groups follow lifetime spend ---- */
  const spend = (id: string) => db.orders.filter((o) => o.customerId === id && ["processing", "shipped", "delivered"].includes(o.status)).reduce((s, o) => s + o.total, 0);
  db.customers.forEach((c) => {
    const s = spend(c.id);
    if (s >= 30000) c.groups.push("grp-vip"); else if (s >= 15000) c.groups.push("grp-gold");
    if (now - new Date(c.joinedAt).getTime() < 30 * D) c.groups.push("grp-new");
    c.groups = [...new Set(c.groups)];
  });

  const ctx: SeedCtx = { now, rng, pick, int, pad, D, H, PAY };
  seedPayments(db, ctx);
  seedShipping(db);
  seedMarketing(db, ctx);
  seedCustomers(db, ctx);
}
const partner0 = (id: string): Partner | undefined => db.partners.find((p) => p.id === id);

/* ---------------- persistence ---------------- */
function persist(): boolean { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { return false; } }

/** Data saved before portraits existed: give each seeded customer (C-2001 to C-2024) a portrait photo. */
function backfillPortraits(): void {
  let changed = false;
  (db.customers || []).forEach((c) => {
    const k = Number(String(c.id).replace("C-", "")) - 2000;
    if (k >= 1 && k <= NAMES.length && (!c.avatar || /^(avatar-\d+\.jpg|customer-\d+\.svg)$/.test(c.avatar))) { c.avatar = NAMES[k - 1][3]; changed = true; }
  });
  if (changed) persist();
}
function load(): void {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as Partial<ShopDb> | null;
      if (d && d.v === 1) { Object.assign(db, d); backfillImages(); backfillPortraits(); fillContent(); return; }
    }
  } catch { /* private mode or corrupt: fall back to the seed */ }
  buildSeed();
  db.imgv = 1;
  fillContent();
}
/* Demo content so customer and product pages never show an empty card: a note on every customer, at least two wishlist
   items each, feedback from customers who have a delivered order, and two delivered orders (with payment and invoice) for
   every product on sale that nobody has ordered yet. Runs on the seed and once on saved data (flag fillv); it only adds. */
const NOTE_BANK = [
  "Prefers WhatsApp updates over phone calls.", "Asked about bulk pricing for office orders.", "Happy with express delivery last time. Offer it again.",
  "Usually shops during sale weekends. Send the next sale preview.", "Wants invoices by email only, no paper copies.", "Called about a late parcel. Resolved with a coupon.",
  "Likes to hear first when new audio gear arrives.", "Pays by UPI. No failed payments so far.", "Collects from the Downtown store when possible.",
];
const FB_BANK: [FeedbackKind, number, string, string, string[]][] = [
  ["store", 5, "Smooth from start to finish", "Easy to order, quick to arrive and exactly as described.", ["easy checkout", "fast delivery"]],
  ["delivery", 5, "Right on time", "Tracking was spot on and the courier called before arriving.", ["on time", "tracking"]],
  ["packaging", 4, "Packed with care", "Everything was wrapped well. A little less plastic would be nice.", ["secure"]],
  ["service", 5, "Helpful support", "Had a question about warranty and got a clear answer the same day.", ["helpful", "quick reply"]],
];
function fillContent(): void {
  if ((db.fillv ?? 0) >= 1) return;
  const now = Date.now();
  const live = cdb.products.filter((p) => p.status === "active");
  db.customers.forEach((c, i) => {
    if (!c.notes || !c.notes.length) c.notes = [{ at: new Date(now - (2 + i % 9) * D - (i * 3 % 7) * H).toISOString(), by: i % 3 ? "Admin" : "Support team", text: NOTE_BANK[i % NOTE_BANK.length] }];
    c.wishlist = c.wishlist || [];
    for (let k = 0; c.wishlist.length < 2 && k < live.length; k++) { const p = live[(i * 5 + k * 7) % live.length]; if (!c.wishlist.includes(p.id)) c.wishlist.push(p.id); }
  });
  let fb = 3101;
  db.feedback = db.feedback || [];
  db.customers.forEach((c, i) => {
    if (db.feedback.some((f) => f.customerId === c.id)) return;
    const o = db.orders.find((x) => x.customerId === c.id && x.status === "delivered");
    if (!o) return;
    const [kind, rating, title, body, tags] = FB_BANK[i % FB_BANK.length];
    const at = new Date(o.deliveredAt || o.updatedAt).getTime() + (20 + i % 30) * H;
    db.feedback.push({ id: "FB-" + fb++, customerId: c.id, orderId: o.id, kind, rating, title, body, tags, status: "published", date: new Date(Math.min(now, at)).toISOString(), reply: null });
  });
  // products on sale (or archived, so sold before) that no order contains: clone a delivered online order as the template
  const ordered = new Set(db.orders.flatMap((o) => o.items.map((l) => l.productId)));
  const tpl = db.orders.find((o) => o.status === "delivered" && o.channel !== "pos" && o.tracking.length && o.payment.status === "paid" && o.ship.partnerId !== "dreamsfleet" && o.ship.address.city !== "Bengaluru");
  const buyers = db.customers.filter((c) => c.status === "active" && db.orders.some((o) => o.customerId === c.id && o.status === "delivered"));
  let j = 0;
  if (tpl && buyers.length) {
    cdb.products.filter((p) => p.status !== "draft" && !ordered.has(p.id)).forEach((p) => {
      for (let n = 0; n < 2; n++, j++) {
        const cust = buyers[(j * 5 + 3) % buyers.length];
        const created = now - ((p.status === "archived" ? 40 : 8) + j * 5) * D - (j % 5) * H;
        const shift = created - new Date(tpl.createdAt).getTime();
        const move = (s: string): string => (s ? new Date(new Date(s).getTime() + shift).toISOString() : s);
        const o = JSON.parse(JSON.stringify(tpl)) as Order;
        const oldCity = tpl.ship.address.city;
        const a: Partial<CustomerAddress> = cust.addresses[0] || {};
        o.id = "ORD-" + nextSeq("order"); o.customerId = cust.id;
        o.items = [{ productId: p.id, name: p.name, sku: p.sku, qty: 1, price: p.price, image: p.image, icon: p.icon, tone: p.tone }];
        o.subtotal = p.price; o.discount = 0; o.coupon = ""; o.shipFee = p.price >= 999 ? 0 : 60; o.total = o.subtotal + o.shipFee;
        o.tax = Math.round((o.total - o.shipFee) * 18 / 118); o.weight = 0.6; o.notes = ""; o.cancel = null; o.ret = null; o.refundId = "";
        o.payment = { ...tpl.payment, status: "paid", txnId: "" };
        o.ship = { ...o.ship, awb: o.ship.awb ? o.ship.awb.slice(0, 3) + String(4e9 + j * 7919 + n * 104729) : "", address: { name: cust.name, phone: cust.phone, line: a.line || "", city: cust.city, state: cust.state, pin: a.pin || "" }, zoneId: zoneOfState(cust.state).id };
        o.createdAt = move(o.createdAt); o.updatedAt = move(o.updatedAt); o.deliveredAt = move(o.deliveredAt);
        o.timeline.forEach((e) => { e.at = move(e.at); if (e.status === "delivered") e.note = "Delivered to " + cust.name; });
        // the parcel still leaves the Bengaluru warehouse; only the destination stops follow the new customer's city
        o.tracking.forEach((e) => { e.at = move(e.at); if (e.loc === oldCity) e.loc = cust.city; else if (e.loc === oldCity + " hub") e.loc = cust.city + " hub"; });
        db.orders.push(o);
        const paidAt = (o.timeline.find((e) => e.status === "payment") || o.timeline[0]).at;
        newTxn(o, "success", paidAt); newInvoice(o, "paid", paidAt);
      }
    });
  }
  db.orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  db.fillv = 1;
  persist();
}
/* Order lines copy the product photo when the order is placed. Orders saved before the catalog had photos carry an
   empty image, so fill those once from the product they point at (and pick up the product's current name). */
function backfillImages(): void {
  if ((db.imgv ?? 0) >= 1) return;
  (db.orders || []).forEach((o) => (o.items || []).forEach((l) => {
    const p = cdb.products.find((x) => x.id === l.productId);
    if (!p) return;
    if (!l.image && p.image) l.image = p.image;
    if (l.name === "Smart Air Fryer 4L") l.name = p.name;
  }));
  db.imgv = 1;
  persist();
}
load();
/** Persists `db` and tells subscribers (useShop) it changed. Returns false when the browser refuses the write (quota exceeded, private mode); the change then lives for this page view only. */
export function save(): boolean {
  const ok = persist();
  touch();
  return ok;
}
/** save() that tells the user when storage is full (what the original engine's commit() did). */
export function commit(): boolean {
  const ok = save();
  if (!ok) notify.error("Storage is full, so this change will be lost on reload.");
  return ok;
}
try { if (!localStorage.getItem(KEY)) persist(); } catch { /* storage unavailable */ }

/** Wipes the saved shop data and reloads (reseeds on the next load). */
export function resetShop(): void {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  location.reload();
}

export function uid(prefix: string): string { return prefix + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

/* ---------------- lookups ---------------- */
export const customer = (id: string): Customer | undefined => db.customers.find((c) => c.id === id);
export const order = (id: string): Order | undefined => db.orders.find((o) => o.id === id);
export const partner = (id: string): Partner | undefined => db.partners.find((p) => p.id === id);
export const shipMethod = (id: string): ShipMethod | undefined => db.shipMethods.find((m) => m.id === id);
export const zone = (id: string): Zone | undefined => db.zones.find((z) => z.id === id);
export const group = (id: string): Group | undefined => db.groups.find((g) => g.id === id);
export const ordersOf = (cid: string): Order[] => db.orders.filter((o) => o.customerId === cid);
/** Statuses that count towards spend. */
export const LIVE: OrderStatus[] = ["processing", "shipped", "delivered"];
export interface CustomerStats { orders: number; live: number; spent: number; aov: number; last: string }
/** Lifetime figures for a customer. Spend counts orders that were accepted and not cancelled or returned. */
export function customerStats(cid: string): CustomerStats {
  const all = ordersOf(cid);
  const live = all.filter((o) => LIVE.includes(o.status));
  const spent = live.reduce((s, o) => s + o.total, 0);
  const last = all.reduce((m, o) => (new Date(o.createdAt) > m ? new Date(o.createdAt) : m), new Date(0));
  return { orders: all.length, live: live.length, spent, aov: live.length ? spent / live.length : 0, last: all.length ? last.toISOString() : "" };
}
export const initials = (name: string): string => { const w = String(name).split(/\s+/).filter(Boolean); return ((w[0] || "?")[0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase(); };
export const addressLine = (a: Partial<Pick<Address, "line" | "city" | "state" | "pin">>): string => [a.line, a.city, a.state, a.pin].filter(Boolean).join(", ");

export { img, OUTLETS, outletName };
