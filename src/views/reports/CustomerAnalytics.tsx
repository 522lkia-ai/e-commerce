import DashPage, { DashBlock } from "@/components/module/DashPage";
import { HBars } from "@/components/charts/SvgCharts";
import SimpleTable, { type TableCol } from "@/components/ui/SimpleTable";
import ExportButton from "@/components/ui/ExportButton";
import Person from "@/components/ui/Person";
import Pill from "@/components/ui/Pill";
import { dl, dpp, RANGES, sum } from "@/views/dashboard/shared/model";
import { cityRows, cohorts, cust, pctOf, topCustomers, type Cohort } from "./shared/model";
import { money, moneyShort, num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

function kpis(range: number): Kpi[] {
  const c = cust(range);
  const t = c.rows;
  return [
    { label: "Active customers", value: c.total, icon: "ti-users", tone: "sky", trend: t.map((x) => x.total), ...dl(c.total, c.prevTotal) },
    { label: "New customers", value: c.fresh, icon: "ti-user-plus", tone: "sage", trend: t.map((x) => x.fresh), ...dl(c.fresh, c.prevFresh) },
    { label: "Repeat purchase rate", value: c.repeat, decimals: 1, suffix: "%", icon: "ti-repeat", tone: "gold", trend: t.map((x) => pctOf(x.returning, x.total)), ...dpp(c.repeat, c.prevRepeat) },
    { label: "Avg. lifetime value", value: Math.round(c.clv), prefix: "₹", icon: "ti-heart-handshake", tone: "plum", trend: t.map((_, i) => c.clv + Math.sin(i) * 90), delta: "3.4 orders each", deltaTone: "chip-muted", note: "" },
  ];
}

const COHORT_COLS: TableCol<Cohort>[] = [
  { label: "Cohort", cell: (c) => <b className="text-ink">{c.label}</b> },
  { label: "New", num: true, cell: (c) => num(c.size) },
  ...["Month 0", "Month 1", "Month 2", "Month 3", "Month 4", "Month 5"].map((label, k): TableCol<Cohort> => ({
    label,
    num: true,
    cell: (c) => {
      const v = c.ret[k];
      return v == null ? (
        <span className="text-muted">–</span>
      ) : (
        <span className="inline-block min-w-[3rem] rounded-lg px-2 py-1 text-center text-xs font-bold tabular-nums text-ink" style={{ background: `color-mix(in srgb,#c98a1b ${Math.min(55, v * (k ? 1.6 : 0.5))}%,transparent)` }}>{v}%</span>
      );
    },
  })),
];

export default function CustomerAnalytics() {
  const co = cohorts();
  return (
    <DashPage group="reports" routeKey="customerAnalytics" title="Customer Analytics" icon="ti-users" description="New vs returning buyers, retention cohorts, segments and where customers live." gridId="blocks" ranges={RANGES} kpis={kpis}>
      {(range) => {
        const cities = cityRows(range);
        const tot = sum(cities, (x) => x.customers);
        const top = topCustomers(range);
        return (
          <>
            <DashBlock
              span={4}
              title="Retention cohorts"
              sub="Share of each monthly signup cohort that bought again"
              right={<ExportButton file="retention-cohorts.csv" headers={["Cohort", "New customers", "M0", "M1", "M2", "M3", "M4", "M5"]} rows={co.map((c) => [c.label, c.size, ...c.ret.map((v) => (v == null ? "" : v + "%"))])} />}
            >
              <SimpleTable min={40} rows={co} cols={COHORT_COLS} />
            </DashBlock>
            <DashBlock span={2} title="Top cities" sub="Customers in the period">
              <HBars items={cities.slice(0, 6).map((x) => ({ label: x.city, value: x.customers, sub: `${Math.round((x.customers / tot) * 100)}% of customers · ${moneyShort(x.revenue)}` }))} />
            </DashBlock>
            <DashBlock
              span={6}
              title="Top customers"
              sub="Highest spenders in the period"
              right={<ExportButton file="top-customers.csv" headers={["Customer", "City", "Segment", "Orders", "Total spend", "Last order (days)"]} rows={top.map((c) => [c.name, c.city, c.seg[0], c.orders, Math.round(c.spend), c.last])} />}
            >
              <SimpleTable
                min={44}
                rows={top}
                cols={[
                  { label: "Customer", cell: (c) => <Person name={c.name} sub={c.city} /> },
                  { label: "Segment", cell: (c) => <Pill label={c.seg[0]} tone={c.seg[1]} /> },
                  { label: "Orders", num: true, cell: (c) => num(c.orders) },
                  { label: "Total spend", num: true, cell: (c) => <b className="text-ink">{money(c.spend)}</b> },
                  { label: "Avg. order", num: true, cell: (c) => money(c.spend / c.orders) },
                  { label: "Last order", num: true, cell: (c) => <span className="text-muted">{c.last}d ago</span> },
                ]}
              />
            </DashBlock>
          </>
        );
      }}
    </DashPage>
  );
}
