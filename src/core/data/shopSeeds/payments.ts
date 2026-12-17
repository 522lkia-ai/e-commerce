/* Payments seed: payment methods, tax rates and weekly payouts. Runs after orders, txns, refunds and invoices exist. */
import type { PayMethodId, Payout, SeedCtx, ShopDb, Txn } from "../shop";

const METHOD_META: Record<PayMethodId, [feePct: number, feeFixed: number, min: number, max: number, desc: string, sandbox: boolean]> = {
  upi: [0.4, 0, 1, 100000, "Instant bank-to-bank payments through any UPI app.", false],
  card: [2, 3, 1, 500000, "Visa, Mastercard, RuPay and Amex credit and debit cards.", false],
  netbanking: [1.8, 0, 100, 500000, "Pay directly from 50+ Indian banks.", false],
  wallet: [1.5, 0, 1, 20000, "Paytm, PhonePe and Amazon Pay wallet balances.", true],
  cod: [0, 0, 200, 25000, "Cash collected by the courier at the doorstep.", false],
  cash: [0, 0, 1, 200000, "Cash taken at the outlet counter.", false],
  giftcard: [0, 0, 1, 50000, "Redeem store gift cards and credit notes.", false],
};

export function seed(db: ShopDb, ctx: SeedCtx): void {
  const { PAY, now, rng, D } = ctx;

  db.paymentMethods = (Object.keys(PAY) as PayMethodId[]).map((k, i) => {
    const m = METHOD_META[k];
    const p = PAY[k];
    return { id: k, label: p.label, icon: p.icon, gateway: p.gateway, enabled: true, feePct: m[0], feeFixed: m[1], minAmount: m[2], maxAmount: m[3], codLimit: k === "cod" ? 15000 : null, order: i + 1, desc: m[4], sandbox: m[5] };
  });
  const gift = db.paymentMethods.find((m) => m.id === "giftcard");
  if (gift) gift.enabled = false;

  db.taxRates = ([
    ["gst-0", "GST 0%", 0, "Fresh produce, milk, books", "Essential groceries, printed books"],
    ["gst-5", "GST 5%", 5, "Packaged food, tea, coffee", "Grocery, beverages, footwear under ₹1,000"],
    ["gst-12", "GST 12%", 12, "Processed food, phones, umbrellas", "Kitchen items, mobile accessories"],
    ["gst-18", "GST 18%", 18, "Electronics, apparel, services", "Audio, wearables, bags, accessories, beauty"],
    ["gst-28", "GST 28%", 28, "Luxury goods, aerated drinks", "Premium appliances, cameras"],
  ] as [string, string, number, string, string][]).map((r, i) => ({
    id: r[0], name: r[1], rate: r[2], type: "GST", hsn: r[3], applies: r[4], inclusive: true, isDefault: r[2] === 18, status: r[2] === 28 ? "inactive" : "active", createdAt: new Date(now - (400 - i * 10) * D).toISOString(),
  }));

  const online = (t: Txn) => t.status === "success" && !["cash", "cod", "giftcard"].includes(t.method);
  db.payouts = [];
  for (let w = 0; w < 8; w++) {
    const to = now - w * 7 * D;
    const from = to - 7 * D;
    const inWeek = db.txns.filter((t) => online(t) && new Date(t.at).getTime() > from && new Date(t.at).getTime() <= to);
    let gross = Math.round(inWeek.reduce((s, t) => s + t.amount, 0));
    let fees = Math.round(inWeek.reduce((s, t) => s + t.fee, 0));
    let refunds = Math.round(db.refunds.filter((r) => r.status === "processed" && r.processedAt && new Date(r.processedAt).getTime() > from && new Date(r.processedAt).getTime() <= to).reduce((s, r) => s + r.amount, 0));
    if (gross < 1000) { gross = Math.round((28000 + rng() * 60000) / 10) * 10; fees = Math.round(gross * 0.016); refunds = Math.round(rng() * 4000 / 10) * 10; }
    const status: Payout["status"] = w === 0 ? "scheduled" : w === 1 ? "processing" : w === 3 ? "failed" : "paid";
    const expected = status === "processing" ? now + D : to + 2 * D;
    db.payouts.push({
      id: "PAY-26-" + String(48 - w).padStart(3, "0"), periodFrom: new Date(from).toISOString(), periodTo: new Date(to).toISOString(), gross, fees, refunds, net: gross - fees - refunds,
      status, utr: status === "paid" ? "HDFCR" + String(Math.floor(1e10 + rng() * 9e10)) : "", bank: "HDFC Bank ·· 4821", expectedAt: new Date(expected).toISOString(), paidAt: status === "paid" ? new Date(expected).toISOString() : "",
      note: status === "failed" ? "Bank rejected the transfer: beneficiary account temporarily frozen" : "",
    });
  }
}
