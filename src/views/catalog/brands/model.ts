import { allProducts, db, img, type Brand } from "@/core/data/catalog";

export interface BrandRow { b: Brand; n: number; live: number; rev: number; rating: number; units: number }
export type BrandSort = "name" | "products" | "revenue" | "rating" | "new";
export type BrandStatus = "all" | "active" | "inactive" | "featured";

export const GRADS: [string, string][] = [["#0E8A9C", "#22B8CF"], ["#6d4aa8", "#a78bfa"], ["#b45a32", "#f0a27f"], ["#7a4b06", "#e8a93a"], ["#1f2937", "#4b5563"], ["#2f6694", "#4f86b5"], ["#3d7a55", "#6fd39a"], ["#a8342a", "#e0583a"], ["#c0577f", "#f472b6"], ["#4f7a2d", "#9bc65b"], ["#0b1424", "#1e3a5f"], ["#c98a1b", "#f0c46a"]];

export function initials(name: string): string {
  const w = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || "?").slice(0, 2)).toUpperCase();
}
export const site = (b: { website?: string }): string => (b.website || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
export const logoSrc = (logo: string): string => img(logo);

export function brandRows(version: number): BrandRow[] {
  // `version` is the re-render key: the db is mutated in place, so rows are re-read whenever it changes.
  void version;
  const prods = allProducts();
  return db.brands.map((b) => {
    const ps = prods.filter((p) => p.brandId === b.id), live = ps.filter((p) => p.status === "active"), rated = ps.filter((p) => p.reviews);
    const w = rated.reduce((s, p) => s + p.reviews, 0);
    return { b, n: ps.length, live: live.length, rev: live.reduce((s, p) => s + p.revenue, 0), rating: w ? rated.reduce((s, p) => s + p.rating * p.reviews, 0) / w : 0, units: ps.reduce((s, p) => s + p.total, 0) };
  });
}

const SORT: Record<BrandSort, (a: BrandRow, b: BrandRow) => number> = {
  name: (a, b) => a.b.name.localeCompare(b.b.name), products: (a, b) => b.n - a.n, revenue: (a, b) => b.rev - a.rev,
  rating: (a, b) => b.rating - a.rating, new: (a, b) => new Date(b.b.createdAt).getTime() - new Date(a.b.createdAt).getTime(),
};

export function filterBrands(all: BrandRow[], f: { q: string; status: BrandStatus; country: string; letter: string; sort: BrandSort }): BrandRow[] {
  const q = f.q.trim().toLowerCase();
  return all.filter(({ b }) => {
    if (f.status === "active" && b.status !== "active") return false;
    if (f.status === "inactive" && b.status === "active") return false;
    if (f.status === "featured" && !b.featured) return false;
    if (f.country && b.country !== f.country) return false;
    if (f.letter && b.name[0].toUpperCase() !== f.letter) return false;
    return !q || (b.name + " " + b.country + " " + b.desc + " " + b.website).toLowerCase().includes(q);
  }).sort(SORT[f.sort]);
}
