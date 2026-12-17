import { allProducts, db, subsOf, type Category } from "@/core/data/catalog";
import { pct } from "@/utils/format";

export interface CatRow {
  c: Category;
  products: number;
  live: number;
  subs: { s: ReturnType<typeof subsOf>[number]; n: number }[];
  rev: number;
  share: number;
}

export type CatSort = "order" | "name" | "products" | "revenue" | "new";
export type CatStatus = "all" | "active" | "inactive" | "featured" | "empty";

export function categoryRows(version: number): CatRow[] {
  // `version` is the re-render key: the db is mutated in place, so rows are re-read whenever it changes.
  void version;
  const prods = allProducts();
  const totalRev = prods.filter((p) => p.status === "active").reduce((s, p) => s + p.revenue, 0);
  return db.categories.map((c) => {
    const ps = prods.filter((p) => p.catId === c.id);
    const rev = ps.filter((p) => p.status === "active").reduce((s, p) => s + p.revenue, 0);
    const subs = subsOf(c.id).map((s) => ({ s, n: prods.filter((p) => p.subId === s.id).length }));
    return { c, products: ps.length, live: ps.filter((p) => p.status === "active").length, subs, rev, share: pct(rev, totalRev) };
  });
}

const SORT: Record<CatSort, (a: CatRow, b: CatRow) => number> = {
  order: (a, b) => a.c.order - b.c.order,
  name: (a, b) => a.c.name.localeCompare(b.c.name),
  products: (a, b) => b.products - a.products,
  revenue: (a, b) => b.rev - a.rev,
  new: (a, b) => new Date(b.c.createdAt).getTime() - new Date(a.c.createdAt).getTime(),
};

export function visibleCategories(all: CatRow[], q: string, status: CatStatus, sort: CatSort): CatRow[] {
  const needle = q.trim().toLowerCase();
  return all.filter((r) => {
    if (status === "active" && r.c.status !== "active") return false;
    if (status === "inactive" && r.c.status === "active") return false;
    if (status === "featured" && !r.c.featured) return false;
    if (status === "empty" && r.products) return false;
    return !needle || (r.c.name + " " + r.c.desc + " " + r.subs.map((x) => x.s.name).join(" ")).toLowerCase().includes(needle);
  }).sort(SORT[sort]);
}
