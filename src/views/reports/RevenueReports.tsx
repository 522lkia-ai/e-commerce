import type { CSSProperties } from "react";
import DashPage, { DashBlock } from "@/components/module/DashPage";
import { LineChart } from "@/components/charts/SvgCharts";
import { PALETTE } from "@/components/charts/palette";
import SimpleTable from "@/components/ui/SimpleTable";
import ExportButton from "@/components/ui/ExportButton";
import { dl, dpp, RANGES, sum } from "@/views/dashboard/shared/model";
import { f1, gstOf, periodRows, rev } from "./shared/model";
import { money, moneyShort, num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

function kpis(range: number): Kpi[] {
  const rv = rev(range);
  const rows = periodRows(rv);
  const m = rv.m;
  const keepPrev = rv.refunds / rv.gross;
  return [
    { label: "Gross sales", text: moneyShort(rv.gross), icon: "ti-currency-rupee", tone: "gold", trend: rows.map((r) => r.gross), ...dl(rv.gross, m.prev.gross) },
    { label: "Net sales", text: moneyShort(rv.net), icon: "ti-coin", tone: "sage", trend: rows.map((r) => r.net), ...dl(rv.net, rv.prevNet) },
    { label: "Refunds", text: moneyShort(rv.refunds), icon: "ti-arrow-back-up", tone: "clay", trend: rows.map((r) => r.refunds), ...dpp(keepPrev * 100, keepPrev * 100 + 0.2, { invert: true }), delta: `${f1(keepPrev * 100)}% of gross`, deltaTone: "chip-muted", deltaIcon: "", note: "" },
    { label: "Tax collected", text: moneyShort(rv.tax), icon: "ti-receipt-tax", tone: "plum", trend: rows.map((r) => (r.net * rv.tax) / rv.net), delta: `${f1((rv.tax / rv.net) * 100)}% effective GST`, deltaTone: "chip-muted", note: "" },
  ];
}

/** Thin progress track (template `bar()` helper). */
const Track = ({ p, color }: { p: number; color: string }) => (
  <div className="track" style={{ "--tone": color, minWidth: "4rem" } as CSSProperties}>
    <span style={{ width: `${Math.max(2, Math.round(p))}%` }} />
  </div>
);

export default function RevenueReports() {
  return (
    <DashPage group="reports" routeKey="revenueReports" title="Revenue Reports" icon="ti-coin" description="From gross sales to cash collected: discounts, refunds, tax and shipping." gridId="blocks" ranges={RANGES} kpis={kpis}>
      {(range) => {
        const rv = rev(range);
        const rows = periodRows(rv);
        return (
          <>
            <DashBlock span={6} title="Net revenue trend" sub="Gross vs net sales">
              <p className="sr-only">{`Net revenue ${moneyShort(sum(rows, (r) => r.net))}.`}</p>
              <LineChart
                labels={rows.map((r) => r.short)}
                series={[{ name: "Gross", data: rows.map((r) => r.gross), color: PALETTE[0] }, { name: "Net", data: rows.map((r) => r.net), color: PALETTE[1] }]}
                fmt={moneyShort}
                height={230}
              />
            </DashBlock>
            <DashBlock
              span={6}
              title="Revenue by category"
              sub="Discounts, refunds and tax allocated per category"
              right={
                <ExportButton
                  file={`revenue-by-category-${range}d.csv`}
                  headers={["Category", "Units", "Gross", "Discounts", "Refunds", "Net", "Tax"]}
                  rows={rv.cats.map((c) => [c.name, c.units, c.gross, c.discounts, c.refunds, c.net, c.tax])}
                />
              }
            >
              <SimpleTable
                min={52}
                rows={rv.cats}
                cols={[
                  { label: "Category", cell: (c) => <div className="flex items-center gap-2.5"><span className="size-2.5 rounded-full" style={{ background: c.color }} /><b className="text-ink">{c.name}</b></div> },
                  { label: "Units", num: true, cell: (c) => num(c.units) },
                  { label: "Gross", num: true, cell: (c) => money(c.gross) },
                  { label: "Discounts", num: true, cell: (c) => `−${money(c.discounts)}` },
                  { label: "Refunds", num: true, cell: (c) => `−${money(c.refunds)}` },
                  { label: "Net", num: true, cell: (c) => <b className="text-ink">{money(c.net)}</b> },
                  { label: "GST", num: true, cell: (c) => `${Math.round(gstOf(c.id) * 100)}% · ${money(c.tax)}` },
                  {
                    label: "Share of net",
                    cell: (c) => {
                      const share = (c.net / rv.net) * 100;
                      return (
                        <div className="flex items-center gap-2">
                          <Track p={share * 2.2 > 100 ? 100 : share * 2.2} color={c.color} />
                          <span className="w-9 text-right text-[11px] tabular-nums text-muted">{Math.round(share)}%</span>
                        </div>
                      );
                    },
                  },
                ]}
                foot={[
                  { cell: "Total", className: "text-ink" },
                  { cell: num(sum(rv.cats, (c) => c.units)), num: true },
                  { cell: money(rv.gross), num: true },
                  { cell: `−${money(rv.discounts)}`, num: true },
                  { cell: `−${money(rv.refunds)}`, num: true },
                  { cell: money(rv.net), num: true, className: "text-ink" },
                  { cell: money(rv.tax), num: true },
                  { cell: null },
                ]}
              />
            </DashBlock>
          </>
        );
      }}
    </DashPage>
  );
}
