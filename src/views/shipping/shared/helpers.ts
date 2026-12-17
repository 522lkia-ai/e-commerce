/** Helpers shared by the five Shipping & Delivery pages (top of the original M_shop_shipping). */
import type { FieldOption } from "@/components/shop";
import { db, slug, shipMethod, zone, type Order, type ShipMethod } from "@/core/data/shop";

export const onoff = (s: string): string => (s === "active" ? "active" : "inactive");
export const countBy = (fn: (o: Order) => boolean): number => db.orders.filter(fn).length;
export const etaText = (m: Pick<ShipMethod, "etaMin" | "etaMax">): string =>
  m.etaMax === 0 && m.etaMin === 0 ? "Same day" : m.etaMin === m.etaMax ? `${m.etaMin} day${m.etaMin === 1 ? "" : "s"}` : `${m.etaMin}–${m.etaMax} days`;
export const initialsOf = (name: string): string => {
  const w = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || "?").slice(0, 2)).toUpperCase();
};
export const uniqId = (list: { id: string }[], base: string): string => {
  const b = slug(base) || "item";
  let id = b, k = 2;
  while (list.some((x) => x.id === id)) id = b + "-" + k++;
  return id;
};
export const statusOpts: FieldOption[] = [["active", "Active"], ["inactive", "Inactive"]];

/** Form values come back as string | number | boolean | null. */
export const str = (x: unknown): string => String(x ?? "");
export const nm = (x: unknown): number => Number(x) || 0;

/* ---- shipments ---- */
export const shippedAt = (o: Order): string => (o.timeline.find((e) => e.status === "shipped") || { at: o.createdAt }).at;
export function etaOf(o: Order): Date {
  const m = shipMethod(o.ship.method) || { etaMax: 4 }, z = zone(o.ship.zoneId) || { etaAdd: 0 };
  return new Date(new Date(shippedAt(o)).getTime() + (m.etaMax + z.etaAdd + 1) * 864e5);
}
export const stateOf = (o: Order): string => (o.status === "returned" ? "returned" : o.shipState || "in-transit");
export const lastEv = (o: Order) => o.tracking[o.tracking.length - 1] || { at: shippedAt(o), loc: "Warehouse", note: "" };
export const isDone = (o: Order): boolean => o.status === "delivered" || o.status === "returned";
export const isLive = (o: Order): boolean => o.status === "shipped";
