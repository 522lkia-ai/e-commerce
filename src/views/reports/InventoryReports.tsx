import { useState } from "react";
import DashPage, { DashBlock } from "@/components/module/DashPage";
import SimpleTable from "@/components/ui/SimpleTable";
import ExportButton from "@/components/ui/ExportButton";
import Thumb from "@/components/ui/Thumb";
import Chip from "@/components/ui/Chip";
import { CellTitle } from "@/components/ui/Person";
import FldSelect from "@/components/prime/FldSelect";
import { catName, RANGES, sum } from "@/views/dashboard/shared/model";
import { INV, inv, invRows, type InvFilter, type InvState } from "./shared/model";
import { money, moneyShort, num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

function kpis(range: number): Kpi[] {
  const v = inv(range);
  const turn = (sum(v.rows, (r) => r.p.sold * r.p.cost) * 12) / (v.value || 1);
  const need = v.rows.filter((r) => r.st === "out" || r.st === "low");
  const dead = v.rows.filter((r) => r.st === "dead" && r.total > 0);
  const t = v.rows.slice().sort((a, b) => b.value - a.value);
  return [
    { label: "Inventory value", text: moneyShort(v.value), icon: "ti-building-warehouse", tone: "gold", trend: t.map((r) => r.value), delta: `${num(v.unitsOnHand)} units`, deltaTone: "chip-muted", note: `Retail ${moneyShort(v.retail)}` },
    { label: "Stock turnover", value: turn, decimals: 1, suffix: "×", icon: "ti-repeat", tone: "sage", trend: t.map((r) => (r.p.sold * r.p.cost * 12) / Math.max(1, r.value)), delta: `~${Math.round(365 / turn)} days`, deltaTone: "chip-muted", note: "annualised" },
    { label: "Low or out of stock", value: need.length, icon: "ti-alert-triangle", tone: "clay", delta: `${v.rows.filter((r) => r.st === "out").length} out`, deltaTone: "chip-down", note: `${v.rows.filter((r) => r.st === "low").length} below reorder level` },
    { label: "Dead stock value", text: moneyShort(sum(dead, (r) => r.value)), icon: "ti-hourglass", tone: "plum", delta: `${dead.length} product${dead.length === 1 ? "" : "s"}`, deltaTone: "chip-muted", note: "In stock, no sales" },
  ];
}

export default function InventoryReports() {
  const [filter, setFilter] = useState<InvFilter>("all");
  return (
    <DashPage group="reports" routeKey="inventoryReports" title="Inventory Reports" icon="ti-building-warehouse" description="Stock value, cover, turnover and dead stock, straight from the live catalog." gridId="blocks" ranges={RANGES} kpis={kpis}>
      {(range) => {
        const rows = invRows(range, filter);
        return (
          <DashBlock
            span={6}
            title="Stock position"
            sub="Worst-off products first"
            right={
              <div className="flex flex-wrap items-center gap-2">
                <label className="sr-only" htmlFor="inv-f">Filter by status</label>
                <FldSelect id="inv-f" className="fld fld-sm !w-auto" value={filter} onChange={(e) => setFilter(e.target.value as InvFilter)}>
                  <option value="all">All products</option>
                  {(Object.keys(INV) as InvState[]).map((k) => <option key={k} value={k}>{INV[k][1]}</option>)}
                </FldSelect>
                <ExportButton
                  file="stock-position.csv"
                  headers={["Product", "Category", "On hand", "Sold", "Sell-through %", "Days of cover", "Stock value", "Status"]}
                  rows={rows.map((r) => [r.p.name, catName(r.p), r.total, r.sold, Math.round(r.sellThrough), r.cover == null ? "" : Math.round(r.cover), r.value, INV[r.st][1]])}
                />
              </div>
            }
          >
            <SimpleTable
              min={48}
              max="34rem"
              rows={rows}
              empty={false}
              cols={[
                { label: "Product", cell: (r) => <div className="flex items-center gap-3"><Thumb image={r.p.image} tone={r.p.tone} icon={r.p.icon} size="2.4rem" /><CellTitle title={r.p.name} sub={catName(r.p)} /></div> },
                { label: "On hand", num: true, cell: (r) => <b className="text-ink">{num(r.total)}</b> },
                { label: "Sold", num: true, cell: (r) => num(r.sold) },
                { label: "Sell-through", num: true, cell: (r) => `${Math.round(r.sellThrough)}%` },
                { label: "Days of cover", num: true, cell: (r) => (r.cover == null ? <span className="text-muted">No sales</span> : r.total <= 0 ? "0" : num(Math.round(r.cover))) },
                { label: "Stock value", num: true, cell: (r) => money(r.value) },
                { label: "Status", cell: (r) => <Chip status={INV[r.st][0]} label={INV[r.st][1]} /> },
              ]}
            />
          </DashBlock>
        );
      }}
    </DashPage>
  );
}
