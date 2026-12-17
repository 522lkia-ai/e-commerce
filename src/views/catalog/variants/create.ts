import { db, logMove, nextId, variantsOf, type Product } from "@/core/data/catalog";

/** Adds the new option combinations as variants of `p` (SKUs auto-numbered, opening stock logged). */
export function createVariants(p: Product, fresh: Record<string, string>[], total: number, price: number, stock: number): void {
  const taken = new Set([...db.variants.map((v) => v.sku), ...db.products.map((x) => x.sku)]);
  const carry = !variantsOf(p.id).length && p.outlets ? { ...p.outlets } : null;
  fresh.forEach((options, i) => {
    const code = Object.values(options).map((v) => String(v).replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase()).join("-");
    let sku = `${p.sku}-${code}`, n = 2;
    while (taken.has(sku)) sku = `${p.sku}-${code}-${n++}`;
    taken.add(sku);
    const outlets: Record<string, number> = i === 0 && carry ? { ...carry } : { main: 0, mall: 0, airport: 0, online: 0 };
    outlets.main = (outlets.main ?? 0) + stock;
    db.variants.push({ id: nextId("variant"), productId: p.id, options, sku, price, barcode: "", status: "active", outlets, reorder: Math.max(2, Math.round(p.reorder / (total || 1))) });
    if (stock) logMove({ type: "receive", sku, name: p.name, qty: stock, outlet: "main", ref: "OPEN", note: "Opening stock for new variant" });
  });
  if (carry) delete p.outlets;
  p.updatedAt = new Date().toISOString();
}
