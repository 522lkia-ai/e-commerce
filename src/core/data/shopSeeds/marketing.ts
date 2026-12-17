/* Marketing seed: coupons, automatic discounts, flash sales, campaigns, gift cards, affiliates, email campaigns. */
import { db as cdb } from "@/core/data/catalog";
import type { Affiliate, Campaign, Coupon, Discount, EmailCampaign, FlashSale, GiftCard, SeedCtx, ShopDb } from "../shop";

export function seed(db: ShopDb, ctx: SeedCtx): void {
  const { now, rng, pick, int, D, H } = ctx;
  const iso = (t: number) => new Date(t).toISOString();
  const day = (n: number) => iso(now + n * D);
  const used = (code: string) => db.orders.filter((o) => o.coupon === code).length;
  const prods = cdb.products;

  /* ---- coupons ---- */
  // code, desc, type, value, minOrder, maxDiscount, limit, perCustomer, used, startDay, endDay, status, appliesTo, target
  const C: [string, string, Coupon["type"], number, number, number, number, number, number, number, number, Coupon["status"], Coupon["appliesTo"], string][] = [
    ["WELCOME10", "Welcome offer for first-time customers", "percent", 10, 0, 500, 0, 1, used("WELCOME10"), -120, 240, "active", "all", ""],
    ["FESTIVE15", "Festive season sale on everything", "percent", 15, 1500, 750, 500, 2, 0, -2, 25, "active", "all", ""],
    ["FREESHIP", "Free standard delivery", "freeship", 0, 499, 0, 0, 5, 138, -90, 60, "active", "all", ""],
    ["AUDIO200", "₹200 off on audio gear", "flat", 200, 1999, 200, 300, 1, 74, -30, 20, "active", "category", "cat-audio"],
    ["WEEKEND5", "Weekend 5% treat", "percent", 5, 0, 300, 0, 3, 211, -60, 90, "paused", "all", ""],
    ["BRAND12", "12% off Chronos wearables", "percent", 12, 2999, 1200, 200, 1, 31, -14, 30, "active", "brand", "br-chronos"],
    ["DIWALI25", "Diwali mega offer", "percent", 25, 3000, 2000, 1000, 1, 0, 40, 55, "scheduled", "all", ""],
    ["SUMMER20", "Summer clearance", "percent", 20, 1000, 1000, 400, 1, 388, -150, -60, "expired", "all", ""],
    ["FLAT100", "₹100 off your next order", "flat", 100, 799, 100, 0, 2, 96, -45, 45, "active", "all", ""],
    ["VIPONLY", "Members-only early access", "percent", 18, 2500, 1500, 0, 5, 22, -20, 100, "active", "all", ""],
  ];
  db.coupons = C.map((c, i): Coupon => ({
    id: "cp-" + (101 + i), code: c[0], desc: c[1], type: c[2], value: c[3], minOrder: c[4], maxDiscount: c[5], limit: c[6], perCustomer: c[7], used: c[8],
    startsAt: day(c[9]), endsAt: day(c[10]), status: c[11], appliesTo: c[12], target: c[13], groups: c[0] === "VIPONLY" ? ["grp-vip"] : [], createdAt: day(c[9] - 3),
  }));

  /* ---- automatic discounts ---- */
  // name, type, value, scope, target, startDay, endDay, status, stackable, priority, usage
  const DS: [string, Discount["type"], number, Discount["scope"], string, number, number, Discount["status"], boolean, number, number][] = [
    ["Audio week · 10% off", "percent", 10, "category", "cat-audio", -3, 4, "active", false, 1, 182],
    ["Buy 1 get 1 on watch straps", "bogo", 1, "product", prods.find((p) => p.name.includes("Strap"))?.id || prods[0].id, -10, 20, "active", false, 2, 64],
    ["Cart value ₹5,000+ · ₹300 off", "flat", 300, "cart", "", -60, 120, "active", true, 3, 248],
    ["Kitchen clearance · 15% off", "percent", 15, "category", "cat-kitchen", -20, -2, "ended", false, 1, 95],
    ["Keyforge launch · 8% off", "percent", 8, "brand", "br-keyforge", 5, 25, "scheduled", true, 4, 0],
    ["Grocery stock-up · 5% off", "percent", 5, "category", "cat-grocery", -30, 60, "active", true, 5, 412],
    ["Fitness new year · 12% off", "percent", 12, "category", "cat-fit", 60, 80, "scheduled", false, 2, 0],
    ["Dewdrop glow week · ₹150 off", "flat", 150, "brand", "br-dewdrop", -7, 7, "active", false, 3, 57],
  ];
  db.discounts = DS.map((d, i): Discount => ({ id: "ds-" + (201 + i), name: d[0], type: d[1], value: d[2], scope: d[3], target: d[4], startsAt: day(d[5]), endsAt: day(d[6]), status: d[7], stackable: d[8], priority: d[9], usage: d[10], createdAt: day(d[5] - 2) }));

  /* ---- flash sales ---- */
  const fp = (i: number) => prods[i % prods.length];
  const mk = (idx: number, off: number, qty: number, sold: number) => { const p = fp(idx); return { productId: p.id, salePrice: Math.round(p.price * (1 - off) / 10) * 10, qty, sold }; };
  type FlashDraft = Omit<FlashSale, "createdAt">;
  const FS: FlashDraft[] = [
    { id: "fs-301", name: "Midnight audio drop", startsAt: iso(now - 3 * H), endsAt: iso(now + 9 * H), status: "live", tone: "sky", banner: "Up to 30% off premium audio until midnight", items: [mk(0, 0.3, 60, 38), mk(7, 0.25, 30, 21), mk(8, 0.2, 40, 12)] },
    { id: "fs-302", name: "Weekend wearables", startsAt: iso(now + 2 * D), endsAt: iso(now + 4 * D), status: "scheduled", tone: "plum", banner: "Smart watches and bands, 48 hours only", items: [mk(1, 0.18, 40, 0), mk(9, 0.25, 80, 0)] },
    { id: "fs-303", name: "Kitchen flash", startsAt: iso(now - 6 * D), endsAt: iso(now - 5 * D), status: "ended", tone: "gold", banner: "Brew better for less", items: [mk(3, 0.2, 25, 25), mk(13, 0.3, 50, 41), mk(15, 0.15, 20, 14)] },
    { id: "fs-304", name: "Pantry power hour", startsAt: iso(now - 30 * H), endsAt: iso(now - 29 * H), status: "ended", tone: "sage", banner: "One hour. Big savings on pantry staples.", items: [mk(23, 0.25, 100, 100), mk(24, 0.2, 60, 47)] },
  ];
  db.flashSales = FS.map((f): FlashSale => ({ ...f, createdAt: iso(new Date(f.startsAt).getTime() - 3 * D) }));

  /* ---- campaigns ---- */
  // name, channel, objective, budget, spent, startDay, endDay, status, reach, clicks, conv, revenue, audience
  const CP: [string, Campaign["channel"], string, number, number, number, number, Campaign["status"], number, number, number, number, string][] = [
    ["Festive launch teaser", "social", "Awareness", 60000, 21000, -4, 14, "live", 184000, 6300, 210, 96000, "All customers"],
    ["Cart recovery sequence", "email", "Recover carts", 15000, 9800, -40, 60, "live", 12400, 3100, 520, 412000, "Abandoned carts"],
    ["VIP early access", "sms", "Retention", 20000, 8400, -9, 3, "live", 2100, 780, 190, 186000, "VIP"],
    ["Back-to-office desk setup", "ads", "Sales", 120000, 118500, -45, -8, "ended", 410000, 14800, 880, 735000, "Lookalike · buyers"],
    ["App install push", "push", "Installs", 8000, 3600, -6, 12, "live", 28600, 2400, 310, 88000, "Web-only shoppers"],
    ["Diwali mega sale", "ads", "Sales", 250000, 0, 38, 56, "scheduled", 0, 0, 0, 0, "All customers"],
    ["Win back lapsed buyers", "email", "Win back", 12000, 12000, -80, -50, "ended", 9200, 1850, 240, 268000, "No order in 90 days"],
    ["Student season", "social", "Acquisition", 30000, 11400, -15, 20, "paused", 96000, 3900, 120, 54000, "Students"],
    ["Loyalty double points", "email", "Retention", 10000, 0, 3, 17, "draft", 0, 0, 0, 0, "Loyalty Gold"],
  ];
  db.campaigns = CP.map((c, i): Campaign => ({ id: "cm-" + (401 + i), name: c[0], channel: c[1], objective: c[2], budget: c[3], spent: c[4], startsAt: day(c[5]), endsAt: day(c[6]), status: c[7], reach: c[8], clicks: c[9], conversions: c[10], revenue: c[11], audience: c[12], createdAt: day(c[5] - 7) }));

  /* ---- gift cards ---- */
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const code4 = () => Array.from({ length: 4 }, () => chars[Math.floor(rng() * chars.length)]).join("");
  const people = db.customers;
  db.giftCards = Array.from({ length: 14 }, (_, i): GiftCard => {
    const amount = pick([500, 1000, 1000, 2000, 2500, 5000]);
    const issued = now - int(2, 200) * D;
    const buyer = rng() < 0.7 ? pick(people) : null;
    const rec = pick(people);
    let status: GiftCard["status"] = "active";
    let balance = amount;
    let expires = issued + 365 * D;
    if (i % 5 === 1) { status = "redeemed"; balance = 0; }
    else if (i % 5 === 3 && i > 3) { balance = Math.round(amount * (0.2 + rng() * 0.6) / 50) * 50; }
    if (i === 12) { status = "expired"; expires = now - 10 * D; }
    if (i === 13) status = "disabled";
    if (i === 0 || i === 2) expires = now + int(6, 25) * D;
    return {
      id: "gc-" + (501 + i), code: `GC-${code4()}-${code4()}`, amount, balance, issuedTo: buyer ? buyer.id : "", recipientName: rec.name, recipientEmail: rec.email,
      message: pick(["Happy birthday!", "Thank you for everything", "Treat yourself", "Congratulations!", ""]), issuedAt: iso(issued), expiresAt: iso(expires), status, channel: rng() < 0.5 ? "pos" : "online", createdAt: iso(issued),
    };
  });

  /* ---- affiliates ---- */
  // name, site, pct, clicks, orders, sales, status, payout, joinedDaysAgo
  const AF: [string, string, number, number, number, number, Affiliate["status"], string, number][] = [
    ["TechTalk Reviews", "techtalk.example", 8, 14200, 312, 842000, "active", "Bank transfer", 300],
    ["Style With Sana", "stylewithsana.example", 10, 9800, 268, 512000, "active", "UPI", 240],
    ["Home Barista Club", "homebarista.example", 7, 5600, 149, 318000, "active", "Bank transfer", 210],
    ["Fit Notes Daily", "fitnotes.example", 9, 7300, 176, 276000, "active", "UPI", 180],
    ["Deal Hunters India", "dealhunters.example", 6, 21400, 402, 624000, "active", "UPI", 150],
    ["Gadget Guru Vlogs", "gadgetguru.example", 8, 11800, 233, 701000, "suspended", "Bank transfer", 130],
    ["Campus Picks", "campuspicks.example", 5, 2200, 41, 48000, "active", "UPI", 70],
    ["Mindful Living Blog", "mindfulliving.example", 8, 0, 0, 0, "pending", "UPI", 5],
    ["Weekend Wanderer", "weekendwanderer.example", 7, 0, 0, 0, "pending", "Bank transfer", 2],
  ];
  db.affiliates = AF.map((a, i): Affiliate => {
    const earned = Math.round(a[5] * a[2] / 100);
    const paid = a[6] === "pending" ? 0 : Math.round(earned * (0.55 + rng() * 0.35) / 100) * 100;
    const code = a[0].split(" ").map((w) => w[0]).join("").toUpperCase() + a[2];
    return { id: "af-" + (601 + i), name: a[0], email: `hello@${a[1]}`, code, commissionPct: a[2], clicks: a[3], orders: a[4], sales: a[5], earned, paid, status: a[6], joinedAt: day(-a[8]), payoutMethod: a[7], site: a[1], createdAt: day(-a[8]) };
  });

  /* ---- email campaigns ---- */
  // name, subject, segment, status, sendDay(+/- days), sent, openPct, clickPct, unsubs, revenue, template
  const EM: [string, string, string, EmailCampaign["status"], number, number, number, number, number, number, string][] = [
    ["October newsletter", "New arrivals you will love", "All subscribers", "sent", -12, 3200, 41, 6.4, 9, 128000, "newsletter"],
    ["Welcome series · email 1", "Welcome to Dreams POS. Here is 10% off", "New customers", "sent", -3, 540, 62, 14.8, 1, 74000, "welcome"],
    ["Festive early bird", "Festive deals are live, and you are first in", "VIP", "sent", -20, 420, 58, 18.2, 0, 212000, "promo"],
    ["Your cart is waiting", "You left something behind", "All subscribers", "sent", -1, 880, 47, 11.5, 2, 96000, "abandoned-cart"],
    ["We miss you", "A little something to bring you back", "All subscribers", "sent", -35, 1450, 29, 3.1, 21, 38000, "winback"],
    ["Diwali sale announcement", "Biggest sale of the year starts soon", "All subscribers", "scheduled", 6, 0, 0, 0, 0, 0, "promo"],
    ["November newsletter", "What is new this month", "All subscribers", "draft", 14, 0, 0, 0, 0, 0, "newsletter"],
    ["Loyalty points reminder", "Your points are about to expire", "Loyalty Gold", "draft", 9, 0, 0, 0, 0, 0, "promo"],
  ];
  db.emailCampaigns = EM.map((e, i): EmailCampaign => {
    const sent = e[5];
    const delivered = Math.round(sent * 0.985);
    return { id: "em-" + (701 + i), name: e[0], subject: e[1], segment: e[2], status: e[3], sendAt: iso(now + e[4] * D), sent, delivered, opens: Math.round(delivered * e[6] / 100), clicks: Math.round(delivered * e[7] / 100), unsubs: e[8], revenue: e[9], template: e[10], createdAt: iso(now + (e[4] - 5) * D) };
  });
}
