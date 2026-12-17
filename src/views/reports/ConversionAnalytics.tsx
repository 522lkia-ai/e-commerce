import DashPage, { DashBlock } from "@/components/module/DashPage";
import { Funnel, HBars, LineChart } from "@/components/charts/SvgCharts";
import { PALETTE } from "@/components/charts/palette";
import SimpleTable from "@/components/ui/SimpleTable";
import ExportButton from "@/components/ui/ExportButton";
import { dpp, RANGES, split } from "@/views/dashboard/shared/model";
import { conv, REASONS } from "./shared/model";
import { money, num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

function kpis(range: number): Kpi[] {
  const c = conv(range);
  const t = c.trend;
  return [
    { label: "Conversion rate", value: c.rate, decimals: 2, suffix: "%", icon: "ti-filter", tone: "sage", trend: t.map((x) => x.rate), ...dpp(c.rate, c.prevRate) },
    { label: "Add-to-cart rate", value: c.atc, decimals: 1, suffix: "%", icon: "ti-shopping-cart", tone: "gold", trend: t.map((_, i) => c.atc + Math.sin(i * 1.3) * 0.6), ...dpp(c.atc, c.atc - 0.6) },
    { label: "Cart abandonment", value: c.aband, decimals: 1, suffix: "%", icon: "ti-shopping-cart-off", tone: "clay", trend: t.map((_, i) => c.aband + Math.cos(i * 1.1) * 0.9), ...dpp(c.aband, c.aband + 0.8, { invert: true }) },
    { label: "Checkout completion", value: c.co, decimals: 1, suffix: "%", icon: "ti-circle-check", tone: "sky", trend: t.map((_, i) => c.co + Math.sin(i * 0.9) * 1.1), ...dpp(c.co, c.co - 0.5) },
  ];
}

export default function ConversionAnalytics() {
  return (
    <DashPage group="reports" routeKey="conversionAnalytics" title="Conversion Analytics" icon="ti-filter" description="Where shoppers drop off between landing and paying, by device and source." gridId="blocks" ranges={RANGES} kpis={kpis}>
      {(range) => {
        const c = conv(range);
        const n = split(c.abandoned, REASONS.map((x) => x[1]));
        return (
          <>
            <DashBlock span={3} title="Conversion funnel" sub="From session to order">
              <Funnel steps={c.steps} />
            </DashBlock>
            <DashBlock span={3} title="Conversion rate trend" sub="Orders ÷ sessions">
              <p className="sr-only">{`Conversion rate ${c.rate.toFixed(2)} percent.`}</p>
              <LineChart labels={c.trend.map((x) => x.label)} series={[{ name: "Conversion", data: c.trend.map((x) => Math.round(x.rate * 100)), color: PALETTE[1] }]} fmt={(v) => (v / 100).toFixed(2) + "%"} height={230} />
            </DashBlock>
            <DashBlock
              span={4}
              title="Conversion by device and source"
              sub="Sessions, orders and revenue per segment"
              right={
                <ExportButton
                  file="conversion-segments.csv"
                  headers={["Type", "Segment", "Sessions", "Orders", "Conversion %", "Revenue"]}
                  rows={c.segs.map((s) => [s.type, s.key, s.sessions, s.orders, +s.conv.toFixed(2), Math.round(s.revenue)])}
                />
              }
            >
              <SimpleTable
                min={44}
                rows={c.segs}
                cols={[
                  {
                    label: "Segment",
                    cell: (s) => (
                      <div className="flex items-center gap-2.5">
                        <span className="oc-ico tone-gold" style={{ width: "1.9rem", height: "1.9rem" }}><i className={`ti ${s.icon}`} /></span>
                        <div className="min-w-0"><p className="text-[13px] font-bold text-ink">{s.key}</p><p className="text-[11px] text-muted">{s.type}</p></div>
                      </div>
                    ),
                  },
                  { label: "Sessions", num: true, cell: (s) => num(s.sessions) },
                  { label: "Orders", num: true, cell: (s) => num(s.orders) },
                  { label: "Conversion", num: true, cell: (s) => <b className="text-ink">{s.conv.toFixed(2)}%</b> },
                  {
                    label: "vs average",
                    num: true,
                    cell: (s) => {
                      const d = ((s.conv - c.rate) / c.rate) * 100;
                      return <span className={`chip ${d >= 0 ? "chip-up" : "chip-down"}`}>{d >= 0 ? "+" : "−"}{Math.abs(d).toFixed(0)}%</span>;
                    },
                  },
                  { label: "Revenue", num: true, cell: (s) => money(s.revenue) },
                ]}
              />
            </DashBlock>
            <DashBlock span={2} title="Why carts are abandoned" sub="Share of abandoned carts">
              <HBars fmt={(v) => v + "%"} items={REASONS.map((x, i) => ({ label: x[0], value: x[1], sub: `${num(n[i])} carts` }))} />
            </DashBlock>
          </>
        );
      }}
    </DashPage>
  );
}
