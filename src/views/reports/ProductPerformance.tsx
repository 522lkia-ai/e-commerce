import { useState } from "react";
import DashPage, { DashBlock } from "@/components/module/DashPage";
import SimpleTable from "@/components/ui/SimpleTable";
import ExportButton from "@/components/ui/ExportButton";
import Thumb from "@/components/ui/Thumb";
import Stars from "@/components/ui/Stars";
import { CellTitle } from "@/components/ui/Person";
import FldSelect from "@/components/prime/FldSelect";
import { biz, catName, dl, RANGES, sum } from "@/views/dashboard/shared/model";
import { f1, ppRows, SORTS, type PpSort } from "./shared/model";
import { money, moneyShort, num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

function kpis(range: number, sort: PpSort): Kpi[] {
  const m = biz(range);
  const profit = m.gross - m.cogs;
  const revs = sum(m.P, (x) => x.p.reviews);
  const rating = sum(m.P, (x) => x.p.rating * x.p.reviews) / revs;
  const t = ppRows(range, sort).sort(SORTS.revenue[1]);
  return [
    { label: "Units sold", value: m.units, icon: "ti-package", tone: "sky", trend: t.map((x) => x.units), ...dl(m.units, m.prev.units) },
    { label: "Product revenue", text: moneyShort(m.gross), icon: "ti-currency-rupee", tone: "gold", trend: t.map((x) => x.revenue), ...dl(m.gross, m.prev.gross) },
    { label: "Gross profit", text: moneyShort(profit), icon: "ti-coin", tone: "sage", trend: t.map((x) => x.revenue - x.cost), delta: `${f1(m.margin)}% margin`, deltaTone: "chip-muted", note: "" },
    { label: "Average rating", value: rating, decimals: 2, suffix: " / 5", icon: "ti-star", tone: "plum", trend: t.map((x) => x.p.rating), delta: `${num(revs)} reviews`, deltaTone: "chip-muted", note: "" },
  ];
}

const marginTone = (m: number) => (m >= 50 ? "chip-up" : m >= 40 ? "chip-gold" : "chip-down");

export default function ProductPerformance() {
  const [sort, setSort] = useState<PpSort>("revenue");
  return (
    <DashPage group="reports" routeKey="productPerformance" title="Product Performance" icon="ti-package" description="Which products earn the most, and which earn it most profitably." gridId="blocks" ranges={RANGES} kpis={(r) => kpis(r, sort)}>
      {(range) => {
        const rows = ppRows(range, sort);
        return (
          <DashBlock
            span={6}
            title="Product ranking"
            sub="Every product with sales in the period"
            right={
              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="pp-sort">Sort products by</label>
                <FldSelect id="pp-sort" className="fld fld-sm !w-auto" value={sort} onChange={(e) => setSort(e.target.value as PpSort)}>
                  {(Object.keys(SORTS) as PpSort[]).map((k) => <option key={k} value={k}>Sort: {SORTS[k][0]}</option>)}
                </FldSelect>
                <ExportButton
                  file="product-performance.csv"
                  headers={["Rank", "Product", "Category", "Units", "Revenue", "Profit", "Margin %", "Rating", "Reviews"]}
                  rows={rows.map((x, i) => [i + 1, x.p.name, catName(x.p), x.units, x.revenue, x.revenue - x.cost, Math.round(x.margin), x.p.rating, x.p.reviews])}
                />
              </div>
            }
          >
            <SimpleTable
              min={50}
              max="34rem"
              rows={rows}
              cols={[
                { label: "#", cell: (_, i) => <span className="text-muted tabular-nums">{i + 1}</span> },
                { label: "Product", cell: (x) => <div className="flex items-center gap-3"><Thumb image={x.p.image} tone={x.p.tone} icon={x.p.icon} size="2.4rem" /><CellTitle title={x.p.name} sub={catName(x.p)} /></div> },
                { label: "Units", num: true, cell: (x) => num(x.units) },
                { label: "Revenue", num: true, cell: (x) => <b className="text-ink">{money(x.revenue)}</b> },
                { label: "Profit", num: true, cell: (x) => money(x.revenue - x.cost) },
                { label: "Margin", num: true, cell: (x) => <span className={`chip ${marginTone(x.margin)}`}>{Math.round(x.margin)}%</span> },
                { label: "Rating", cell: (x) => <div className="flex items-center gap-2"><Stars rating={x.p.rating} /><span className="text-[11px] tabular-nums text-muted">{x.p.rating.toFixed(1)} ({num(x.p.reviews)})</span></div> },
              ]}
            />
          </DashBlock>
        );
      }}
    </DashPage>
  );
}
