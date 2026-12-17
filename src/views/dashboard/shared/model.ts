import { allProducts, cat as catOf, OUTLETS, slug } from "@/core/data/catalog";
import { rng } from "@/core/data/mstore";
import { PALETTE } from "@/components/charts/palette";
import type { Kpi } from "@/components/ui/KpiCards";

/**
 * Shared deterministic business model for the Sales, Analytics and Live dashboards (and later the reports), ported from
 * modules/pages/dashboard.js, so every number reconciles for the same date range.
 */
const DAY = 864e5;

/** Split an integer total across weights so the parts always add up exactly. */
export function split(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  let prev = 0;
  return weights.map((w) => {
    acc += w;
    const cur = Math.round((total * acc) / sum);
    const v = cur - prev;
    prev = cur;
    return v;
  });
}

export const sum = <T,>(arr: T[], f: (x: T) => number = (x) => x as unknown as number): number => arr.reduce((s, x) => s + f(x), 0);

export const RANGES: [string, string][] = [["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]];

type KpiDelta = Pick<Kpi, "delta" | "deltaTone" | "deltaIcon" | "note">;

/** Delta chip props for a metric versus the previous period. `invert` when lower is better. */
export function dl(cur: number, prev: number, { invert = false } = {}): KpiDelta {
  const d = prev ? ((cur - prev) / prev) * 100 : 0;
  const good = invert ? d <= 0 : d >= 0;
  return { delta: `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}%`, deltaTone: good ? "chip-up" : "chip-down", deltaIcon: d >= 0 ? "ti-trending-up" : "ti-trending-down", note: "vs previous period" };
}

/** Delta chip props for a rate measured in percentage points. */
export function dpp(cur: number, prev: number, { invert = false } = {}): KpiDelta {
  const d = cur - prev;
  const good = invert ? d <= 0 : d >= 0;
  return { delta: `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)} pp`, deltaTone: good ? "chip-up" : "chip-down", deltaIcon: d >= 0 ? "ti-trending-up" : "ti-trending-down", note: "vs previous period" };
}

const pad = (n: number) => String(n).padStart(2, "0");
export const fmtDay = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
export const mmss = (s: number) => `${Math.floor(s / 60)}m ${pad(Math.round(s % 60))}s`;
export const hourLabel = (h: number) => `${h % 12 || 12}${h < 12 ? "a" : "p"}`;

const WEEK = [1.12, 0.88, 0.9, 0.95, 1, 1.1, 1.25]; // Sunday .. Saturday
export const HOUR_W = [1, 0.6, 0.4, 0.3, 0.3, 0.5, 1, 2, 3.5, 4.6, 5.4, 6, 6.4, 6, 5.4, 5.2, 5.6, 6.4, 7.6, 8.4, 7.6, 5.8, 3.4, 1.8];
const CHANNEL_SHARE: Record<string, number> = { online: 0.38, main: 0.31, mall: 0.22, airport: 0.09 };

export interface Segment { key: string; share: number; cf: number; icon: string }
export const SOURCES: Segment[] = [
  { key: "Organic search", share: 0.34, cf: 1, icon: "ti-search" },
  { key: "Direct", share: 0.24, cf: 1.35, icon: "ti-click" },
  { key: "Social media", share: 0.17, cf: 0.55, icon: "ti-heart" },
  { key: "Paid ads", share: 0.13, cf: 0.9, icon: "ti-chart-bar" },
  { key: "Email", share: 0.08, cf: 1.9, icon: "ti-receipt" },
  { key: "Referral", share: 0.04, cf: 0.8, icon: "ti-world" },
];
export const DEVICES: Segment[] = [
  { key: "Mobile", share: 0.62, cf: 0.82, icon: "ti-device-mobile" },
  { key: "Desktop", share: 0.31, cf: 1.4, icon: "ti-building-store" },
  { key: "Tablet", share: 0.07, cf: 1.05, icon: "ti-device-mobile" },
];

export interface DayRow { date: Date; label: string; orders: number; gross: number }
export interface Bucket extends DayRow { to: Date }
export interface Channel { id: string; name: string; place: string; icon: string; share: number; color: string; gross: number; orders: number }

export function biz(range: number) {
  const k = range / 30;
  const P = allProducts()
    .filter((p) => p.sold > 0)
    .map((p, i) => {
      const units = Math.max(1, Math.round(p.sold * k * (0.92 + rng(7000 + i)() * 0.16)));
      return { p, units, revenue: units * p.price, cost: units * p.cost };
    });
  const gross = sum(P, (x) => x.revenue);
  const units = sum(P, (x) => x.units);
  const cogs = sum(P, (x) => x.cost);
  const orders = Math.round(units / 1.65);
  const aov = gross / orders;
  const g = 0.04 + rng(range * 3)() * 0.09;
  const prev = {
    gross: gross / (1 + g),
    orders: orders / (1 + g * 0.6),
    units: units / (1 + g * 0.8),
    aov: aov / (1 + g * 0.4),
    margin: ((gross - cogs) / gross) * 100 - (0.3 + rng(range)() * 0.9),
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dates = Array.from({ length: range }, (_, i) => new Date(today.getTime() - (range - 1 - i) * DAY));
  const w = dates.map((d, i) => WEEK[d.getDay()] * (1 + (g * i) / range) * (0.9 + rng(900 + Math.round(d.getTime() / DAY))() * 0.2));
  const oD = split(orders, w);
  const gD = split(Math.round(gross), w.map((x, i) => x * (0.95 + rng(300 + i + range)() * 0.1)));
  const days: DayRow[] = dates.map((d, i) => ({ date: d, label: fmtDay(d), orders: oD[i], gross: gD[i] }));

  const sessions = Math.round(orders / (0.0262 * (0.97 + rng(range + 5)() * 0.06)));
  const channels: Channel[] = OUTLETS.map((o, i) => ({ ...o, share: CHANNEL_SHARE[o.id], color: PALETTE[i], gross: 0, orders: 0 }));
  const chGross = split(Math.round(gross), channels.map((c) => c.share));
  const chOrders = split(orders, channels.map((c) => c.share * (0.97 + rng(range + 11 + c.share * 100)() * 0.06)));
  channels.forEach((c, i) => {
    c.gross = chGross[i];
    c.orders = chOrders[i];
  });
  return { range, P, gross, units, cogs, orders, aov, margin: ((gross - cogs) / gross) * 100, prev, days, sessions, prevSessions: sessions / (1 + g * 0.9), growth: g, channels, hours: split(orders, HOUR_W) };
}

export type Biz = ReturnType<typeof biz>;

/** Merge days into buckets (weekly for 90 days) so long ranges stay readable. */
export function buckets(days: DayRow[], size = days.length > 40 ? 7 : 1): Bucket[] {
  const out: Bucket[] = [];
  for (let i = 0; i < days.length; i += size) {
    const part = days.slice(i, i + size);
    out.push({ date: part[0].date, label: size > 1 ? fmtDay(part[0].date) : part[0].label, to: part[part.length - 1].date, orders: sum(part, (d) => d.orders), gross: sum(part, (d) => d.gross) });
  }
  return out;
}

/** Split sessions/orders over segments (devices, sources) so the parts add up to the totals. */
export function segments(list: Segment[], m: Biz) {
  const ses = split(m.sessions, list.map((x) => x.share));
  const ord = split(m.orders, list.map((x) => x.share * x.cf));
  return list.map((x, i) => ({ ...x, sessions: ses[i], orders: ord[i], conv: ses[i] ? (ord[i] / ses[i]) * 100 : 0, revenue: ord[i] * m.aov }));
}

export const catName = (p: { catId: string | number }): string => catOf(p.catId as never)?.name ?? "Other";

export function pageList(): [string, string, number][] {
  const top = allProducts().filter((p) => p.sold > 0).sort((a, b) => b.revenue - a.revenue).slice(0, 4);
  return [
    ["/", "Home", 0.2],
    ["/shop", "All products", 0.15],
    ...top.map((p, i): [string, string, number] => [`/p/${slug(p.name)}`, p.name, [0.11, 0.08, 0.07, 0.055][i]]),
    ["/cart", "Cart", 0.08],
    ["/checkout", "Checkout", 0.05],
    ["/category/audio", "Audio", 0.045],
  ];
}
