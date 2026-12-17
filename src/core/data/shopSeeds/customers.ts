/* Customer feedback seed (store, delivery, service, packaging experience). Collection: db.feedback */
import type { Feedback, FeedbackKind, SeedCtx, ShopDb } from "../shop";

const TEXT: Record<FeedbackKind, [string, string, string[]][]> = {
  store: [["Lovely shopping experience", "The store was easy to browse and checkout took under a minute.", ["easy checkout"]], ["Great range", "Found everything I needed in one place at fair prices.", ["range", "pricing"]], ["Prices felt high", "Good products but I found a few items cheaper elsewhere.", ["pricing"]]],
  delivery: [["Arrived a day early", "The parcel reached me ahead of schedule and the tracking was accurate.", ["fast delivery", "tracking"]], ["Delivery was fine", "Took the promised five days. Courier was polite.", ["on time"]], ["Late and no updates", "The order was delayed by three days and tracking did not move.", ["late", "tracking"]]],
  service: [["Support sorted it quickly", "My query was answered within an hour and fully resolved.", ["helpful", "quick reply"]], ["Helpful staff", "The counter staff helped me pick the right product.", ["helpful"]], ["Took too long to reply", "I had to follow up twice before getting an answer.", ["slow reply"]]],
  packaging: [["Beautifully packed", "Everything was wrapped securely and looked premium.", ["premium", "secure"]], ["Well protected", "No damage at all, the box was sturdy.", ["secure"]], ["Box arrived dented", "The outer box was crushed, luckily the product was fine.", ["damaged box"]]],
};
const REPLIES = ["Thank you for the lovely feedback! We are delighted to have you.", "Thanks for telling us. We are sorry about this and have shared it with the team.", "We appreciate the detailed note and are working to improve."];

export function seed(db: ShopDb, ctx: SeedCtx): void {
  const { rng, pick, int, now, H, pad } = ctx;
  const kinds = Object.keys(TEXT) as FeedbackKind[];
  const statuses = ["published", "published", "published", "published", "pending", "hidden"];
  db.feedback = [];
  db.wishlistOffers = [];
  for (let i = 0; i < 30; i++) {
    const cust = db.customers[Math.floor(rng() * 23)];
    const mine = db.orders.filter((o) => o.customerId === cust.id);
    const o = mine.find((x) => x.status === "delivered") || mine[0];
    const roll = rng();
    const rating = roll < 0.45 ? 5 : roll < 0.75 ? 4 : roll < 0.88 ? 3 : roll < 0.95 ? 2 : 1;
    const band = rating >= 4 ? 0 : rating === 3 ? 1 : 2;
    const kind = kinds[i % kinds.length];
    const t = TEXT[kind][band === 1 ? (rng() < 0.5 ? 1 : 2) : band === 0 ? (rng() < 0.5 ? 0 : 1) : 2];
    const status = (i < 4 ? "pending" : pick(statuses)) as Feedback["status"];
    const date = new Date(now - (i * 28 + int(1, 20)) * H).toISOString();
    db.feedback.push({
      id: "FB-" + pad(3001 + i, 4), customerId: cust.id, orderId: o ? o.id : "", kind, rating, title: t[0], body: t[1], tags: t[2], status, date,
      reply: status === "published" && rng() < 0.35 ? { text: REPLIES[band], at: new Date(new Date(date).getTime() + 5 * H).toISOString() } : null,
    });
  }
  db.feedback.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}
