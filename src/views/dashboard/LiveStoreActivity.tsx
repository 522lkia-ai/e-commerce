import { useEffect, useState } from "react";
import DashPage, { DashBlock } from "@/components/module/DashPage";
import { LineChart, HBars } from "@/components/charts/SvgCharts";
import { PALETTE } from "@/components/charts/palette";
import SimpleTable from "@/components/ui/SimpleTable";
import { CellTitle, IconTile } from "@/components/ui/Person";
import ExportButton from "@/components/ui/ExportButton";
import { createLive, livePages, tickLive, type EventKind, type LiveState } from "./shared/liveModel";
import { money, moneyShort, num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

const EVENT: Record<EventKind, [icon: string, tone: string]> = {
  view: ["ti-eye", "sky"],
  cart: ["ti-shopping-cart", "gold"],
  checkout: ["ti-credit-card", "plum"],
  order: ["ti-receipt", "sage"],
};

const clock = (t: number) => new Date(t).toLocaleTimeString("en-IN", { hour12: false });
const secs = (ts: number) => {
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  return s < 5 ? "just now" : s < 60 ? `${s}s ago` : `${Math.floor(s / 60)}m ago`;
};

function kpis(L: LiveState): Kpi[] {
  const h = L.hist;
  const back = h[Math.max(0, h.length - 21)].v;
  const pct = back ? ((L.visitors - back) / back) * 100 : 0;
  return [
    { label: "Visitors right now", text: num(L.visitors), icon: "ti-users", tone: "sky", trend: h.slice(-24).map((x) => x.v), delta: `${pct >= 0 ? "+" : "−"}${Math.abs(pct).toFixed(1)}%`, deltaTone: pct >= 0 ? "chip-up" : "chip-down", deltaIcon: pct >= 0 ? "ti-trending-up" : "ti-trending-down", note: "vs 1 min ago" },
    { label: "Active carts", text: num(L.carts), icon: "ti-shopping-cart", tone: "gold", note: `Worth about ${moneyShort(L.carts * L.aov)} in the baskets` },
    { label: "Orders today", text: num(L.ordersToday), icon: "ti-receipt", tone: "sage", note: `${L.feed.filter((e) => e.kind === "order").length} in the latest feed` },
    { label: "Revenue today", text: moneyShort(L.revToday), icon: "ti-currency-rupee", tone: "plum", note: `Avg order ${money(L.revToday / Math.max(1, L.ordersToday))}` },
  ];
}

export default function LiveStoreActivity() {
  const [L] = useState(createLive);
  const [, setTick] = useState(0);

  // the simulation advances every 3 seconds while the tab is visible
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      tickLive(L);
      setTick((n) => n + 1);
    }, 3000);
    return () => clearInterval(t);
  }, [L]);

  const pages = livePages(L);

  return (
    <DashPage
      group="dashboard"
      routeKey="liveStoreActivity"
      title="Live Store Activity"
      icon="ti-activity"
      description="Real-time visitors, carts and orders. Updates every few seconds."
      gridId="blocks"
      ranges={[["20", "Last minute"], ["60", "Last 3 min"], ["120", "Last 6 min"]]}
      kpis={() => kpis(L)}
      animate={false}
    >
      {(range) => {
        const w = L.hist.slice(-range);
        return (
          <>
            <DashBlock span={3} animate={false} title="Visitors online" sub="Live count, sampled every 3 seconds">
              <p className="sr-only">{`${L.visitors} visitors online now.`}</p>
              <LineChart labels={w.map((x) => clock(x.t))} series={[{ name: "Visitors", data: w.map((x) => x.v), color: PALETTE[2] }]} height={230} />
              <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
                {([["Now", L.visitors], ["Peak", Math.max(...w.map((x) => x.v))], ["Lowest", Math.min(...w.map((x) => x.v))]] as const).map(([label, v]) => (
                  <div key={label} className="rounded-2xl border border-line p-3">
                    <dt className="text-[11px] text-muted">{label}</dt>
                    <dd className="text-lg font-extrabold tabular-nums text-ink">{num(v)}</dd>
                  </div>
                ))}
              </dl>
            </DashBlock>
            <DashBlock span={3} animate={false} title="Live feed" sub="Newest events first" right={<span className="chip chip-up"><span className="dot" />Live</span>}>
              <ul className="divide-y divide-line" aria-live="off">
                {L.feed.slice(0, 8).map((e, i) => (
                  <li key={`${e.ts}-${i}`} className="flex items-center gap-3 py-2.5">
                    <IconTile icon={EVENT[e.kind][0]} tone={EVENT[e.kind][1]} size="2rem" />
                    <div className="min-w-0 flex-1">
                      <p className={`truncate text-[13px] ${e.kind === "order" ? "font-bold" : "font-medium"} text-ink`}>{e.text}</p>
                      {e.sub && <p className="text-[11px] text-muted">{e.sub}</p>}
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted">{secs(e.ts)}</span>
                  </li>
                ))}
              </ul>
            </DashBlock>
            <DashBlock span={3} animate={false} title="Outlet activity" sub="Orders in the last hour, by channel">
              <HBars items={L.outlets.map((o) => ({ label: o.name, value: o.orders, sub: `${money(o.rev)} sold this hour` }))} />
            </DashBlock>
            <DashBlock
              span={3}
              animate={false}
              title="Active pages"
              sub="What shoppers are looking at right now"
              right={<ExportButton file="active-pages.csv" headers={["Page", "Path", "Visitors", "Share %"]} rows={pages.map((p) => [p.title, p.path, p.now, Math.round((p.now / L.visitors) * 100)])} />}
            >
              <SimpleTable
                min={20}
                rows={pages}
                cols={[
                  { label: "Page", cell: (p) => <CellTitle title={p.title} sub={p.path} /> },
                  { label: "Visitors", num: true, cell: (p) => <b className="text-ink">{num(p.now)}</b> },
                  { label: "Share", num: true, cell: (p) => `${Math.round((p.now / L.visitors) * 100)}%` },
                ]}
              />
            </DashBlock>
          </>
        );
      }}
    </DashPage>
  );
}
