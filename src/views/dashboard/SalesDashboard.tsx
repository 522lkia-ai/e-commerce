import { useMemo } from "react";
import DashPage, { DashBlock } from "@/components/module/DashPage";
import { LineChart, BarChart, Donut, HBars } from "@/components/charts/SvgCharts";
import { PALETTE } from "@/components/charts/palette";
import SimpleTable from "@/components/ui/SimpleTable";
import Person from "@/components/ui/Person";
import Pill from "@/components/ui/Pill";
import ExportButton from "@/components/ui/ExportButton";
import { OUTLETS, allProducts } from "@/core/data/catalog";
import { CITIES, NAMES, rng } from "@/core/data/mstore";
import { biz, buckets, catName, dl, dpp, hourLabel, RANGES } from "./shared/model";
import { money, moneyShort, num } from "@/utils/format";
import type { Kpi } from "@/components/ui/KpiCards";

const STATUSES = ["delivered", "delivered", "shipped", "processing", "paid", "pending", "delivered", "cancelled", "shipped", "paid"];
const PAYMENTS = ["UPI", "Card", "UPI", "COD", "Wallet", "Card", "UPI", "Net banking", "UPI", "Card"];

interface RecentOrder { id: string; customer: string; city: string; outlet: string; item: string; more: number; amount: number; pay: string; status: string; mins: number }

function recentOrders(n = 10): RecentOrder[] {
  const r = rng(4242);
  const P = allProducts().filter((p) => p.sold > 0 && p.status === "active");
  let mins = 0;
  return Array.from({ length: n }, (_, i) => {
    const p = P[r.int(0, P.length - 1)];
    const qty = r.int(1, 3);
    mins += r.int(4, 52);
    return {
      id: "ORD-" + (10480 - i),
      customer: NAMES[(i * 7 + 3) % NAMES.length],
      city: CITIES[(i * 5 + 2) % CITIES.length],
      outlet: OUTLETS[r.int(0, 3)].name,
      item: p.name,
      more: qty - 1,
      amount: p.price * qty,
      pay: PAYMENTS[i],
      status: STATUSES[i],
      mins,
    };
  });
}

const since = (m: number) => (m < 60 ? `${m}m ago` : `${Math.floor(m / 60)}h ${m % 60}m ago`);

function kpis(range: number): Kpi[] {
  const m = biz(range);
  const b = buckets(m.days);
  return [
    { label: "Revenue", text: moneyShort(m.gross), icon: "ti-currency-rupee", tone: "gold", trend: b.map((x) => x.gross), ...dl(m.gross, m.prev.gross) },
    { label: "Orders", value: m.orders, icon: "ti-shopping-cart", tone: "sky", trend: b.map((x) => x.orders), ...dl(m.orders, m.prev.orders) },
    { label: "Average order value", value: Math.round(m.aov), prefix: "₹", icon: "ti-receipt", tone: "sage", trend: b.map((x) => x.gross / Math.max(1, x.orders)), ...dl(m.aov, m.prev.aov) },
    { label: "Gross margin", value: m.margin, decimals: 1, suffix: "%", icon: "ti-percentage", tone: "plum", trend: b.map((_, i) => m.margin + Math.sin(i * 1.3) * 0.8), ...dpp(m.margin, m.prev.margin) },
  ];
}

export default function SalesDashboard() {
  const orders = useMemo(() => recentOrders(), []);
  return (
    <DashPage
      group="dashboard"
      routeKey="salesDashboard"
      title="Sales Dashboard"
      icon="ti-chart-line"
      description="Revenue, orders and best sellers across every outlet and the online store."
      gridId="blocks"
      ranges={RANGES}
      kpis={kpis}
    >
      {(range) => {
        const m = biz(range);
        const b = buckets(m.days);
        const top = b.reduce((a, x) => (x.gross > a.gross ? x : a), b[0]);
        const pk = m.hours.indexOf(Math.max(...m.hours));
        return (
          <>
            <DashBlock span={4} title="Revenue trend" sub="Gross sales per day (weekly on 90 days)">
              <p className="sr-only">{`Revenue ${moneyShort(m.gross)} over ${range} days. Best period ${top.label} at ${moneyShort(top.gross)}.`}</p>
              <LineChart labels={b.map((x) => x.label)} series={[{ name: "Revenue", data: b.map((x) => x.gross), color: PALETTE[0] }]} fmt={moneyShort} />
            </DashBlock>
            <DashBlock span={2} title="Sales by channel" sub="Outlets and online store">
              <Donut segments={m.channels.map((c) => ({ label: c.name, value: c.gross, color: c.color }))} big={moneyShort(m.gross)} small="gross sales" size="8rem" fmt={moneyShort} />
            </DashBlock>
            <DashBlock span={3} title="Orders by hour" sub="When customers buy, all channels combined">
              <p className="sr-only">{`Busiest hour is ${hourLabel(pk)} with ${m.hours[pk]} orders.`}</p>
              <BarChart labels={m.hours.map((_, h) => hourLabel(h))} data={m.hours} height={210} />
              <p className="mt-2 text-[11px] text-muted">
                Peak hour <b className="text-ink">{hourLabel(pk)}–{hourLabel((pk + 1) % 24)}</b> with {num(m.hours[pk])} orders ({Math.round((m.hours[pk] / m.orders) * 100)}% of the period).
              </p>
            </DashBlock>
            <DashBlock span={3} title="Top products" sub="Ranked by revenue">
              <HBars
                fmt={moneyShort}
                items={m.P.slice().sort((a, c) => c.revenue - a.revenue).slice(0, 6).map((x) => ({ label: x.p.name, value: x.revenue, sub: `${num(x.units)} units · ${catName(x.p)}` }))}
              />
            </DashBlock>
            <DashBlock
              span={6}
              title="Recent orders"
              sub="Latest activity across all channels"
              right={
                <ExportButton
                  file="recent-orders.csv"
                  headers={["Order", "Customer", "City", "Item", "Outlet", "Payment", "Amount", "Status", "Placed"]}
                  rows={orders.map((o) => [o.id, o.customer, o.city, o.item, o.outlet, o.pay, o.amount, o.status, since(o.mins)])}
                />
              }
            >
              <SimpleTable
                min={56}
                rows={orders}
                cols={[
                  { label: "Order", cell: (o) => <b className="text-ink">{o.id}</b> },
                  { label: "Customer", cell: (o) => <Person name={o.customer} sub={o.city} /> },
                  { label: "Item", cell: (o) => <>{o.item}{o.more > 0 && <span className="text-muted"> +{o.more} more</span>}</> },
                  { label: "Outlet", cell: (o) => o.outlet },
                  { label: "Payment", cell: (o) => o.pay },
                  { label: "Amount", num: true, cell: (o) => <b className="text-ink">{money(o.amount)}</b> },
                  { label: "Status", cell: (o) => <Pill label={o.status} /> },
                  { label: "Placed", cell: (o) => <span className="text-muted">{since(o.mins)}</span> },
                ]}
              />
            </DashBlock>
          </>
        );
      }}
    </DashPage>
  );
}
