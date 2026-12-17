import DashPage, { DashBlock } from "@/components/module/DashPage";
import { LineChart, Donut, HBars } from "@/components/charts/SvgCharts";
import { PALETTE } from "@/components/charts/palette";
import SimpleTable from "@/components/ui/SimpleTable";
import ExportButton from "@/components/ui/ExportButton";
import { biz, dl, RANGES, sum } from "@/views/dashboard/shared/model";
import { periodRows, rev, type PeriodRow } from "./shared/model";
import { money, moneyShort, num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

function kpis(range: number): Kpi[] {
  const rv = rev(range);
  const m = rv.m;
  const rows = periodRows(rv);
  return [
    { label: "Gross sales", text: moneyShort(rv.gross), icon: "ti-currency-rupee", tone: "gold", trend: rows.map((r) => r.gross), ...dl(rv.gross, m.prev.gross) },
    { label: "Net sales", text: moneyShort(rv.net), icon: "ti-coin", tone: "sage", trend: rows.map((r) => r.net), ...dl(rv.net, rv.prevNet) },
    { label: "Orders", value: m.orders, icon: "ti-shopping-cart", tone: "sky", trend: rows.map((r) => r.orders), ...dl(m.orders, m.prev.orders) },
    { label: "Units sold", value: m.units, icon: "ti-package", tone: "plum", trend: rows.map((r) => r.units), ...dl(m.units, m.prev.units) },
  ];
}

export default function SalesReports() {
  return (
    <DashPage group="reports" routeKey="salesReports" title="Sales Reports" icon="ti-chart-line" description="Gross and net sales by period, category and channel." gridId="blocks" ranges={RANGES} kpis={kpis}>
      {(range) => {
        const rv = rev(range);
        const rows = periodRows(rv);
        const t = (k: keyof Omit<PeriodRow, "label" | "short">) => sum(rows, (r) => r[k]);
        const top = rv.cats.slice(0, 5);
        const rest = sum(rv.cats.slice(5), (c) => c.gross);
        const m = biz(range);
        return (
          <>
            <DashBlock span={4} title="Net sales trend" sub="After discounts and refunds">
              <p className="sr-only">{`Net sales ${moneyShort(t("net"))} across ${rows.length} periods.`}</p>
              <LineChart labels={rows.map((r) => r.short)} series={[{ name: "Net sales", data: rows.map((r) => r.net), color: PALETTE[1] }]} fmt={moneyShort} />
            </DashBlock>
            <DashBlock span={2} title="Sales by category" sub="Gross sales share">
              <Donut
                segments={[...top.map((c) => ({ label: c.name, value: c.gross, color: c.color })), ...(rest ? [{ label: "Other", value: rest, color: "#94a3b8" }] : [])]}
                big={moneyShort(rv.gross)}
                small="gross"
                size="8rem"
                fmt={moneyShort}
              />
            </DashBlock>
            <DashBlock
              span={4}
              title="Sales by period"
              sub="Daily on 7 and 30 days, weekly on 90 days"
              right={
                <ExportButton
                  file={`sales-report-${range}d.csv`}
                  headers={["Period", "Orders", "Units", "Gross", "Discounts", "Refunds", "Net sales", "AOV"]}
                  rows={rows.map((r) => [r.label, r.orders, r.units, r.gross, r.discounts, r.refunds, r.net, Math.round(r.aov)])}
                />
              }
            >
              <SimpleTable
                min={46}
                max="26rem"
                rows={rows}
                cols={[
                  { label: "Period", cell: (r) => <b className="text-ink">{r.label}</b> },
                  { label: "Orders", num: true, cell: (r) => num(r.orders) },
                  { label: "Units", num: true, cell: (r) => num(r.units) },
                  { label: "Gross", num: true, cell: (r) => money(r.gross) },
                  { label: "Discounts", num: true, cell: (r) => <span className="text-muted">−{money(r.discounts)}</span> },
                  { label: "Refunds", num: true, cell: (r) => <span className="text-muted">−{money(r.refunds)}</span> },
                  { label: "Net sales", num: true, cell: (r) => <b className="text-ink">{money(r.net)}</b> },
                  { label: "AOV", num: true, cell: (r) => money(r.aov) },
                ]}
                foot={[
                  { cell: "Total", className: "text-ink" },
                  { cell: num(t("orders")), num: true },
                  { cell: num(t("units")), num: true },
                  { cell: money(t("gross")), num: true },
                  { cell: `−${money(t("discounts"))}`, num: true },
                  { cell: `−${money(t("refunds"))}`, num: true },
                  { cell: money(t("net")), num: true, className: "text-ink" },
                  { cell: money(t("gross") / Math.max(1, t("orders"))), num: true },
                ]}
              />
            </DashBlock>
            <DashBlock span={2} title="Sales by channel" sub="Gross sales per outlet">
              <HBars fmt={moneyShort} items={m.channels.map((c) => ({ label: c.name, value: c.gross, color: c.color, sub: `${num(c.orders)} orders · ${Math.round(c.share * 100)}% share` }))} />
            </DashBlock>
          </>
        );
      }}
    </DashPage>
  );
}
