/* Persisted demo data for the non-catalog modules. Same idea as catalog.ts: seed once, keep in localStorage.
     const orders = coll('orders', () => [...]);   // returns a live array; mutate it, then persist('orders')
     const cfg = settings('store-profile', { name: 'Dreams POS' });   // live object; mutate, then persistSettings('store-profile') */
const P = 'dreams-pos:mod:';
const cache: Record<string, unknown[]> = {};
const objs: Record<string, object> = {};

export function coll<T = Record<string, unknown>>(name: string, seed: () => T[]): T[] {
    if (cache[name]) return cache[name] as T[];
    let rows: unknown = null;
    try { rows = JSON.parse(localStorage.getItem(P + name) as string); } catch { /* corrupt or unavailable */ }
    if (!Array.isArray(rows)) { rows = seed(); try { localStorage.setItem(P + name, JSON.stringify(rows)); } catch { /* ignore */ } }
    return (cache[name] = rows as unknown[]) as T[];
}
export function persist(name: string): boolean { try { localStorage.setItem(P + name, JSON.stringify(cache[name])); return true; } catch { return false; } }

export function settings<T extends object>(name: string, defaults: T): T {
    if (objs[name]) return objs[name] as T;
    let o: unknown = null;
    try { o = JSON.parse(localStorage.getItem(P + 's:' + name) as string); } catch { /* ignore */ }
    return (objs[name] = { ...defaults, ...(o && typeof o === 'object' ? o : {}) }) as T;
}
export function persistSettings(name: string): boolean { try { localStorage.setItem(P + 's:' + name, JSON.stringify(objs[name])); return true; } catch { return false; } }

export function nextId(prefix: string, rows: { id?: unknown }[], start = 1001): string {
    const n = rows.reduce<number>((m, r) => { const k = parseInt(String(r.id).replace(/\D/g, ''), 10); return Number.isFinite(k) && k > m ? k : m; }, start - 1);
    return prefix + (n + 1);
}

/* ---- seeding helpers: deterministic, so every machine sees the same demo data ---- */
export interface Rng {
    (): number;
    int: (lo: number, hi: number) => number;
    pick: <T>(arr: T[]) => T;
    chance: (p: number) => boolean;
}
export function rng(seed: number): Rng {
    let a = seed >>> 0;
    const r = (() => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }) as Rng;
    r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    r.pick = <T,>(arr: T[]): T => arr[Math.floor(r() * arr.length)];
    r.chance = p => r() < p;
    return r;
}
export const ago = (days: number, hours = 0): string => new Date(Date.now() - days * 864e5 - hours * 36e5).toISOString();
export const ahead = (days: number): string => new Date(Date.now() + days * 864e5).toISOString();
export const NAMES: string[] = ['Vikram Singh', 'Meera Iyer', 'Ananya Rao', 'Rohan Mehta', 'Kavya Nair', 'Arjun Kapoor', 'Sneha Patel', 'Imran Sheikh', 'Divya Menon', 'Karthik Raj', 'Pooja Verma', 'Aditya Joshi', 'Neha Gupta', 'Sandeep Rao', 'Priya Sharma', 'Rahul Khanna', 'Isha Reddy', 'Manish Jain', 'Tanvi Desai', 'Farhan Ali'];
export const CITIES: string[] = ['Mumbai', 'Chennai', 'Bengaluru', 'Pune', 'Kochi', 'Delhi', 'Ahmedabad', 'Hyderabad', 'Kolkata', 'Jaipur', 'Lucknow', 'Coimbatore'];
export const slugify = (s: string): string => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
export const emailOf = (name: string): string => slugify(name).replace(/-/g, '.') + '@example.com';
export const phoneOf = (r: Rng): string => '+91 9' + String(r.int(100000000, 999999999));

export function resetModules(): void {
    try { Object.keys(localStorage).filter(k => k.startsWith(P)).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ }
}
