/* Shipping seed: delivery charge rules (one per zone x method) and the surcharge settings. */
import type { ShopDb } from "../shop";

const FACTOR: Record<string, number> = { "z-local": 0.6, "z-south": 1, "z-west": 1.25, "z-north": 1.5, "z-east": 1.6, "z-ne": 2.2 };

export function seed(db: ShopDb): void {
  db.charges = [];
  let n = 1;
  db.zones.forEach((z) => {
    const k = FACTOR[z.id] || 1.3;
    z.methods.filter((id) => id !== "pickup").forEach((mid) => {
      const m = db.shipMethods.find((x) => x.id === mid);
      if (!m) return;
      db.charges.push({
        id: "ch-" + n++, zoneId: z.id, methodId: mid,
        base: Math.round(m.base * k / 5) * 5, perKg: Math.round(m.perKg * k), freeOver: m.freeOver ? Math.round(m.freeOver * (0.8 + k * 0.2) / 50) * 50 : 0, status: "active",
      });
    });
  });
  db.settings = Object.assign(db.settings || {}, { ship: { fuelPct: 4, codFee: 40, handling: 0, roundUp: true, defaultWeight: 0.5 } });
}
