import { allProducts, cat, db, type Category, type SubCategory } from "@/core/data/catalog";

export interface SubRow { s: SubCategory; parent: Category | undefined; n: number; rev: number }
export type SubSort = "name" | "parent" | "products" | "new";
export type SubStatus = "all" | "active" | "inactive" | "empty";

export function subRows(version: number): SubRow[] {
  // `version` is the re-render key: the db is mutated in place, so rows are re-read whenever it changes.
  void version;
  const prods = allProducts();
  return db.subs.map((s) => ({
    s, parent: cat(s.catId),
    n: prods.filter((p) => p.subId === s.id).length,
    rev: prods.filter((p) => p.subId === s.id && p.status === "active").reduce((t, p) => t + p.revenue, 0),
  }));
}

const SORT: Record<SubSort, (a: SubRow, b: SubRow) => number> = {
  name: (a, b) => a.s.name.localeCompare(b.s.name),
  parent: (a, b) => (a.parent ? a.parent.order : 99) - (b.parent ? b.parent.order : 99) || a.s.name.localeCompare(b.s.name),
  products: (a, b) => b.n - a.n,
  new: (a, b) => new Date(b.s.createdAt).getTime() - new Date(a.s.createdAt).getTime(),
};

export function filterSubs(all: SubRow[], q: string, status: SubStatus, parent: string, sort: SubSort): SubRow[] {
  const needle = q.trim().toLowerCase();
  return all.filter((r) => {
    if (parent && r.s.catId !== parent) return false;
    if (status === "active" && r.s.status !== "active") return false;
    if (status === "inactive" && r.s.status === "active") return false;
    if (status === "empty" && r.n) return false;
    return !needle || (r.s.name + " " + r.s.slug + " " + (r.parent ? r.parent.name : "")).toLowerCase().includes(needle);
  }).sort(SORT[sort]);
}

/** Current categories (re-read when `version` changes, since the db is mutated in place). */
export function categoriesSnapshot(version: number): Category[] {
  void version;
  return [...db.categories];
}
