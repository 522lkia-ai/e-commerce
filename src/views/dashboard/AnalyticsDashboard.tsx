import DashPage, { DashBlock } from "@/components/module/DashPage";
import { LineChart, Donut, HBars } from "@/components/charts/SvgCharts";
import { PALETTE } from "@/components/charts/palette";
import SimpleTable from "@/components/ui/SimpleTable";
import { CellTitle } from "@/components/ui/Person";
import ExportButton from "@/components/ui/ExportButton";
import { rng } from "@/core/data/mstore";
import { biz, buckets, DEVICES, dl, dpp, mmss, pageList, RANGES, segments, SOURCES, split, type Biz } from "./shared/model";
import { num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

interface PageRow { path: string; title: string; views: number; uniq: number; time: number; bounce: number }

function pageRows(m: Biz): PageRow[] {
  const pv = Math.round(m.sessions * 4.1);
  const list = pageList();
  const views = split(pv, list.map((x) => x[2]));
  return list.map((x, i) => {
    const r = rng(610 + i);
    return { path: x[0], title: x[1], views: views[i], uniq: Math.round(views[i] * (0.62 + r() * 0.12)), time: 40 + r.int(0, 140), bounce: i < 2 ? 28 + r.int(0, 10) : 36 + r.int(0, 26) };
  });
}

function kpis(range: number): Kpi[] {
  const m = biz(range);
  const visitors = Math.round(m.sessions * 0.71);
  const conv = (m.orders / m.sessions) * 100;
  const convPrev = (m.prev.orders / m.prevSessions) * 100;
  const bounce = 41.2 - m.growth * 20;
  const bouncePrev = 41.2;
  const b = buckets(m.days);
  return [
    { label: "Sessions", value: m.sessions, icon: "ti-activity", tone: "sky", trend: b.map((x) => (x.orders * m.sessions) / m.orders), ...dl(m.sessions, m.prevSessions) },
    { label: "Unique visitors", value: visitors, icon: "ti-users", tone: "gold", trend: b.map((x) => (x.orders * visitors) / m.orders), ...dl(visitors, m.prevSessions * 0.71) },
    { label: "Conversion rate", value: conv, decimals: 2, suffix: "%", icon: "ti-filter", tone: "sage", trend: b.map((_, i) => conv + Math.sin(i * 1.7) * 0.18), ...dpp(conv, convPrev) },
    { label: "Bounce rate", value: bounce, decimals: 1, suffix: "%", icon: "ti-door-exit", tone: "clay", trend: b.map((_, i) => bounce + Math.cos(i * 1.4) * 1.2), ...dpp(bounce, bouncePrev, { invert: true }) },
  ];
}

export default function AnalyticsDashboard() {
  return (
    <DashPage
      group="dashboard"
      routeKey="analyticsDashboard"
      title="Analytics Dashboard"
      icon="ti-chart-pie"
      description="Traffic, audience and engagement across the storefront."
      gridId="blocks"
      ranges={RANGES}
      kpis={kpis}
    >
      {(range) => {
        const m = biz(range);
        const b = buckets(m.days);
        const f = m.sessions / m.orders;
        const rows = pageRows(m);
        return (
          <>
            <DashBlock span={4} title="Sessions" sub="Sessions vs unique visitors">
              <p className="sr-only">{`${num(m.sessions)} sessions over ${range} days.`}</p>
              <LineChart
                labels={b.map((x) => x.label)}
                series={[
                  { name: "Sessions", data: b.map((x) => Math.round(x.orders * f)), color: PALETTE[2] },
                  { name: "Visitors", data: b.map((x) => Math.round(x.orders * f * 0.71)), color: PALETTE[0] },
                ]}
              />
            </DashBlock>
            <DashBlock span={2} title="Traffic sources" sub="Where sessions come from">
              <Donut segments={segments(SOURCES, m).map((s, i) => ({ label: s.key, value: s.sessions, color: PALETTE[i] }))} big={num(m.sessions)} small="sessions" size="8rem" />
            </DashBlock>
            <DashBlock span={2} title="Devices" sub="Sessions and conversion by device">
              <HBars items={segments(DEVICES, m).map((d) => ({ label: d.key, value: d.sessions, sub: `${d.conv.toFixed(2)}% conversion · ${Math.round(d.share * 100)}% of sessions` }))} />
            </DashBlock>
            <DashBlock
              span={4}
              title="Top pages"
              sub="Most viewed pages in the period"
              right={<ExportButton file="top-pages.csv" headers={["Page", "Path", "Views", "Unique", "Avg time (s)", "Bounce %"]} rows={rows.map((r) => [r.title, r.path, r.views, r.uniq, r.time, r.bounce])} />}
            >
              <SimpleTable
                min={34}
                rows={rows}
                cols={[
                  { label: "Page", cell: (r) => <CellTitle title={r.title} sub={r.path} /> },
                  { label: "Views", num: true, cell: (r) => <b className="text-ink">{num(r.views)}</b> },
                  { label: "Unique", num: true, cell: (r) => num(r.uniq) },
                  { label: "Avg. time", num: true, cell: (r) => mmss(r.time) },
                  { label: "Bounce", num: true, cell: (r) => `${r.bounce}%` },
                ]}
              />
            </DashBlock>
          </>
        );
      }}
    </DashPage>
  );
}
