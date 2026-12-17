"use no memo";
import { Chip, EngineListPage, Pill, Sub, type ListConfig } from "@/components/engine";
import { rng, slugify } from "@/core/data/mstore";
import { fmtDate, num } from "@/utils/format";
import { cap, day, isoAgo, kp, linkOk, trend } from "./shared/helpers";

export interface Banner {
  id: string; title: string; placement: string; link: string; start: string; end: string;
  status: string; order: number; tone: string; impressions: number; clicks: number; createdAt: string;
}

const GRAD: Record<string, string> = {
  gold: "linear-gradient(135deg,#c98a1b,#e8a93a)", sage: "linear-gradient(135deg,#3f8a5c,#6fd39a)", sky: "linear-gradient(135deg,#2f6694,#8cc0ec)",
  clay: "linear-gradient(135deg,#c2512b,#f0a27f)", plum: "linear-gradient(135deg,#6f4596,#c4a2e6)",
};
const PLACEMENTS = ["Home hero", "Home strip", "Category top", "Product sidebar", "Checkout", "Popup"];

const bannerSeed = (): Banner[] => {
  const r = rng(311);
  const T = ["Summer Sale", "New Arrivals", "Free Shipping Week", "Festive Mega Deal", "Back to School", "Weekend Flash", "Members Early Access", "Clearance Event", "Home Makeover", "Organic Picks", "Gadget Fest", "Gift Season", "Winter Warmers", "App Exclusive", "Buy 2 Get 1", "Monsoon Offers"];
  return T.map((t, i) => {
    const startOff = r.int(-40, 20), len = r.int(7, 40), end = startOff + len;
    const status = end < 0 ? "expired" : startOff > 0 ? "scheduled" : r.chance(0.2) ? "paused" : "active";
    const imp = status === "scheduled" ? 0 : r.int(4000, 90000);
    return { id: "BN-" + (1001 + i), title: t, placement: r.pick(PLACEMENTS), link: "/collections/" + slugify(t), start: day(startOff), end: day(end), status, order: i + 1, tone: Object.keys(GRAD)[i % 5], impressions: imp, clicks: Math.round((imp * r.int(15, 80)) / 1000), createdAt: isoAgo(60 - i) };
  });
};

const cfg: ListConfig<Banner> = {
  group: "store", current: "websiteBanners", key: "banners", seed: bannerSeed, idPrefix: "BN-", idStart: 1001, title: "Website Banners", icon: "ti-photo", singular: "banner",
  desc: "Schedule promotional banners across the storefront and control where each one appears.",
  defaults: { status: "active", tone: "gold", impressions: 0, clicks: 0, placement: "Home hero", order: 1 }, minWidth: 58,
  kpis: (rows) => {
    const act = rows.filter((r) => r.status === "active"), imp = rows.reduce((s, r) => s + r.impressions, 0), clk = rows.reduce((s, r) => s + r.clicks, 0);
    return [
      kp("Total banners", rows.length, "ti-photo", "gold", "Across all placements", { trend: trend(1), delta: PLACEMENTS.length + " placements", deltaTone: "chip-sky" }),
      kp("Live now", act.length, "ti-broadcast", "sage", "Currently visible", { trend: trend(2), delta: rows.filter((r) => r.status === "scheduled").length + " scheduled", deltaTone: "chip-gold" }),
      kp("Impressions", imp, "ti-eye", "sky", "Lifetime views", { trend: trend(3) }),
      kp("Click-through", imp ? (clk / imp) * 100 : 0, "ti-click", "clay", num(clk) + " clicks", { suffix: "%", decimals: 2, trend: trend(4) }),
    ];
  },
  tabs: [["all", "All", () => true], ["active", "Active", (r) => r.status === "active"], ["scheduled", "Scheduled", (r) => r.status === "scheduled"], ["paused", "Paused", (r) => r.status === "paused"], ["expired", "Expired", (r) => r.status === "expired"]],
  filters: [{ key: "placement", label: "All placements", options: PLACEMENTS }],
  search: ["title", "placement", "link"],
  sorts: [["order", "Sort order", (a, b) => a.order - b.order], ["new", "Newest", (a, b) => b.createdAt.localeCompare(a.createdAt)], ["end", "Ending soon", (a, b) => a.end.localeCompare(b.end)]],
  columns: [
    {
      label: "Banner",
      cell: (r, c) => c.link(r, (
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-20 shrink-0 place-items-center overflow-hidden rounded-lg px-1 text-center text-[9px] font-extrabold leading-tight text-white shadow-sm" style={{ background: GRAD[r.tone] || GRAD.gold }}>{r.title}</span>
          <div className="min-w-0"><p className="truncate text-[13px] font-bold text-ink">{r.title}</p><p className="truncate text-[11px] text-muted">{r.link}</p></div>
        </div>
      )),
    },
    { label: "Placement", cell: (r) => <Chip tone="sky">{r.placement}</Chip> },
    { label: "Schedule", cell: (r) => <><p className="text-xs text-ink">{fmtDate(r.start)}</p><Sub>{"to " + fmtDate(r.end)}</Sub></> },
    { label: "Status", cell: (r) => <Pill label={r.status} /> },
    { label: "CTR", num: true, cell: (r) => (r.impressions ? <><b className="tabular-nums text-ink">{((r.clicks / r.impressions) * 100).toFixed(1)}%</b><br /><Sub>{num(r.clicks) + " clicks"}</Sub></> : <span className="text-muted">-</span>) },
    { label: "Order", num: true, key: "order" },
  ],
  detail: (r) => (
    <>
      <div className="grid h-36 place-items-center rounded-2xl p-4 text-center text-xl font-extrabold text-white" style={{ background: GRAD[r.tone] || GRAD.gold }}>{r.title}</div>
      <dl className="grid grid-cols-2 gap-3 text-xs">
        <div><dt className="text-muted">Placement</dt><dd className="font-bold text-ink">{r.placement}</dd></div>
        <div><dt className="text-muted">Status</dt><dd><Pill label={r.status} /></dd></div>
        <div><dt className="text-muted">Starts</dt><dd className="font-bold text-ink">{fmtDate(r.start)}</dd></div>
        <div><dt className="text-muted">Ends</dt><dd className="font-bold text-ink">{fmtDate(r.end)}</dd></div>
        <div><dt className="text-muted">Impressions</dt><dd className="font-bold tabular-nums text-ink">{num(r.impressions)}</dd></div>
        <div><dt className="text-muted">Clicks</dt><dd className="font-bold tabular-nums text-ink">{num(r.clicks)}</dd></div>
        <div className="col-span-2"><dt className="text-muted">Link</dt><dd className="break-all font-bold text-ink">{r.link}</dd></div>
      </dl>
    </>
  ),
  detailTitle: (r) => r.title,
  form: {
    title: "Add banner", sub: "Choose where it appears and when it runs.", wide: true,
    fields: [
      { name: "title", label: "Title", required: true, max: 60, col: 2 },
      { name: "placement", label: "Placement", type: "select", options: PLACEMENTS },
      { name: "tone", label: "Colour", type: "select", options: Object.keys(GRAD).map((k) => [k, cap(k)] as const) },
      { name: "link", label: "Link", required: true, placeholder: "/collections/summer", col: 2, validate: linkOk },
      { name: "start", label: "Starts", type: "date", required: true },
      { name: "end", label: "Ends", type: "date", required: true, validate: (v, a) => (String(v) >= String(a.start) ? "" : "End date must be on or after the start date.") },
      { name: "status", label: "Status", type: "select", options: [["active", "Active"], ["scheduled", "Scheduled"], ["paused", "Paused"], ["expired", "Expired"]] },
      { name: "order", label: "Sort order", type: "number", min: 1, max: 99, required: true, hint: "Lower numbers show first." },
    ],
  },
  bulk: [{ id: "on", label: "Activate", icon: "ti-player-play", set: { status: "active" } }, { id: "off", label: "Pause", icon: "ti-player-pause", set: { status: "paused" } }],
  actions: [
    { id: "pause", icon: "ti-player-pause", label: "Pause", show: (r) => r.status === "active", run: (r, a) => { r.status = "paused"; a.toast("Banner paused", "info"); } },
    { id: "play", icon: "ti-player-play", label: "Activate", show: (r) => r.status === "paused" || r.status === "scheduled", run: (r, a) => { r.status = "active"; a.toast("Banner activated"); } },
  ],
  export: [["ID", (r) => r.id], ["Title", (r) => r.title], ["Placement", (r) => r.placement], ["Start", (r) => r.start], ["End", (r) => r.end], ["Status", (r) => r.status], ["Impressions", (r) => r.impressions], ["Clicks", (r) => r.clicks]],
};

export default function WebsiteBanners() {
  return <EngineListPage cfg={cfg} />;
}
