import { useEffect, useState } from "react";
import type { ChartConfiguration } from "chart.js";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { notify } from "@/core/ui/feedback";
import { money } from "@/utils/format";
import { HOURS, ORDER_STATUS, PAYMENTS, PROFIT_SHARE, RANGES, RANGE_BUTTONS, STORE_TARGETS, type RangeKey } from "./data";
import { Bar, Count, RingFill } from "./motion";
import { COLORS, axisBase, gradient, themeColors, tooltipStyle, useChart } from "./useChart";

const compact = (v: number) => (v >= 1e7 ? (v / 1e7).toFixed(1) + "Cr" : v >= 1e5 ? (v / 1e5).toFixed(1) + "L" : v >= 1e3 ? Math.round(v / 1e3) + "k" : String(v));
const profitOf = (revenue: number[]) => revenue.map((v) => Math.round(v * PROFIT_SHARE));

/* ---------- Revenue intelligence ---------- */
function revenueConfig(): ChartConfiguration<"line"> {
  const c = themeColors();
  const first = RANGES.monthly;
  return {
    type: "line",
    data: {
      labels: first.labels,
      datasets: [
        {
          label: "Revenue",
          data: first.revenue,
          borderColor: COLORS.indigo,
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: "#fff",
          pointHoverBorderColor: COLORS.indigo,
          pointHoverBorderWidth: 3,
          backgroundColor: (ctx) => gradient(ctx.chart, "rgba(99,102,241,0.32)", "rgba(99,102,241,0)"),
        },
        { label: "Profit", data: profitOf(first.revenue), borderColor: COLORS.cyan, borderWidth: 2, borderDash: [6, 5], fill: false, tension: 0.4, pointRadius: 0, pointHoverRadius: 5 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      animation: { duration: 1200, easing: "easeOutQuart" },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltipStyle(),
          callbacks: {
            label: (ctx) => " " + ctx.dataset.label + ": " + money(ctx.parsed.y ?? 0),
            afterBody: (items) => {
              const i = items[0].dataIndex;
              const sets = items[0].chart.data.datasets;
              const rev = Number(sets[0].data[i]);
              const pr = Number(sets[1].data[i]);
              return "Margin " + ((pr / rev) * 100).toFixed(1) + "%";
            },
          },
        },
      },
      scales: {
        x: { ...axisBase(), grid: { display: false } },
        y: { ...axisBase(), ticks: { color: c.text, padding: 8, callback: (v) => "₹" + compact(Number(v)) } },
      },
    },
  };
}

function RevenueCard() {
  const [range, setRange] = useState<RangeKey>("monthly");
  const { canvasRef, chartRef } = useChart(revenueConfig);
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const set = RANGES[range];
    chart.data.labels = set.labels;
    chart.data.datasets[0].data = set.revenue;
    chart.data.datasets[1].data = profitOf(set.revenue);
    chart.update();
  }, [range, chartRef]);

  return (
    <Card className="p-5 xl:col-span-8" aria-labelledby="revenue-title">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 id="revenue-title" className="card-title text-lg">Revenue Intelligence</h3>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-indigo-500" />Revenue</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-cyan-400" />Profit</span>
            <span className="badge badge-success !px-2 !py-0.5 !text-[10px] normal-case tracking-normal">Margin 31%</span>
          </div>
        </div>
        <div className="seg" role="group" aria-label="Revenue period">
          {RANGE_BUTTONS.map((b) => (
            <button key={b.key} type="button" aria-pressed={range === b.key} className={range === b.key ? "is-active" : undefined} onClick={() => setRange(b.key)}>{b.label}</button>
          ))}
        </div>
      </div>
      <div className="relative mt-5 h-72"><canvas ref={canvasRef} id="revenue-chart" role="img" aria-label="Revenue and profit over time" /></div>
    </Card>
  );
}

/* ---------- Donuts ---------- */
function donutConfig(items: { label: string; value: number; color: string }[], cutout: string): ChartConfiguration<"doughnut"> {
  return {
    type: "doughnut",
    data: {
      labels: items.map((i) => i.label),
      datasets: [{ data: items.map((i) => i.value), backgroundColor: items.map((i) => i.color), borderColor: "transparent", borderWidth: 0, hoverOffset: 8, spacing: 3 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout,
      animation: { animateRotate: true, duration: 1100 },
      plugins: {
        legend: { display: false },
        tooltip: { ...tooltipStyle(), callbacks: { label: (ctx) => " " + ctx.label + ": " + ctx.parsed.toLocaleString("en-IN") } },
      },
    },
  };
}

const orderDonut = () => donutConfig(ORDER_STATUS, "74%");
const paymentDonut = () => donutConfig(PAYMENTS, "68%");

function OrderIntelligence() {
  const { canvasRef, chartRef } = useChart(orderDonut);
  const [shown, setShown] = useState<boolean[]>(() => ORDER_STATUS.map(() => true));
  const toggle = (i: number) => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.toggleDataVisibility(i);
    chart.update();
    const on = chart.getDataVisibility(i);
    setShown((s) => s.map((v, k) => (k === i ? on : v)));
  };
  return (
    <Card className="p-5 xl:col-span-4" aria-labelledby="orders-intel-title">
      <h3 id="orders-intel-title" className="card-title text-lg">Order Intelligence</h3>
      <p className="text-xs text-muted">3,842 orders · click a status to toggle it</p>
      <div className="relative mx-auto mt-5 h-44 w-44">
        <canvas ref={canvasRef} id="order-donut" role="img" aria-label="Orders by status" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div><p className="text-2xl font-extrabold tabular-nums text-ink">73%</p><p className="text-[11px] text-muted">completed</p></div>
        </div>
      </div>
      <ul className="mt-5 space-y-2 text-sm">
        {ORDER_STATUS.map((s, i) => (
          <li key={s.label}>
            <button type="button" aria-pressed={shown[i]} onClick={() => toggle(i)} className={`legend-chip flex w-full items-center justify-between rounded-lg px-2 py-1.5 transition hover:bg-surface-2${shown[i] ? "" : " is-off"}`}>
              <span className="flex items-center gap-2 text-ink"><span className={`size-2.5 rounded-full ${s.dot}`} />{s.label}</span>
              <span className="tabular-nums text-muted">{s.value.toLocaleString("en-IN")} · <b className="text-ink">{s.pct}</b></span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- Sales performance ---------- */
function targetConfig(): ChartConfiguration<"bar"> {
  const c = themeColors();
  return {
    type: "bar",
    data: {
      labels: STORE_TARGETS.labels,
      datasets: [
        { label: "Target", data: STORE_TARGETS.target, backgroundColor: "rgba(148,163,184,0.35)", borderRadius: 8, barPercentage: 0.6, categoryPercentage: 0.7 },
        { label: "Actual", data: STORE_TARGETS.actual, backgroundColor: (ctx) => gradient(ctx.chart, "#818CF8", "#4F46E5"), borderRadius: 8, barPercentage: 0.6, categoryPercentage: 0.7 },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: { ...tooltipStyle(), callbacks: { label: (ctx) => " " + ctx.dataset.label + ": " + money((ctx.parsed.y ?? 0) * 1000) } },
      },
      scales: {
        x: { ...axisBase(), grid: { display: false } },
        y: { ...axisBase(), ticks: { color: c.text, callback: (v) => "₹" + v + "k" } },
      },
    },
  };
}

function hourlyConfig(): ChartConfiguration<"bar"> {
  const peak = HOURS.sales.indexOf(Math.max(...HOURS.sales));
  return {
    type: "bar",
    data: {
      labels: HOURS.labels,
      datasets: [{ label: "Orders", data: HOURS.sales, backgroundColor: HOURS.sales.map((_, i) => (i === peak ? COLORS.cyan : "rgba(99,102,241,0.35)")), borderRadius: 6, barPercentage: 0.7 }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { ...tooltipStyle(), callbacks: { label: (ctx) => " " + ctx.parsed.y + " orders" } } },
      scales: {
        x: { ...axisBase(), grid: { display: false } },
        y: { ...axisBase(), display: false },
      },
    },
  };
}

const STORE_BARS = [
  ["Downtown", "103% of target", 100, "bg-indigo-500"],
  ["Mall Outlet", "94% of target", 94, "bg-violet-500"],
  ["Airport", "93% of target", 93, "bg-amber-500"],
  ["Online", "109% of target", 100, "bg-cyan-400"],
] as const;

function SalesPerformance() {
  const { canvasRef: targetRef } = useChart(targetConfig);
  const { canvasRef: hourlyRef } = useChart(hourlyConfig);
  return (
    <Card className="p-5 xl:col-span-7" aria-labelledby="sales-perf-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="sales-perf-title" className="card-title text-lg">Sales Performance</h3>
          <p className="text-xs text-muted">Target vs actual, by store (₹ thousands)</p>
        </div>
        <span className="badge badge-success !px-2 !py-0.5 !text-[10px] normal-case tracking-normal">Overall 102%</span>
      </div>
      <div className="relative mt-4 h-56"><canvas ref={targetRef} id="target-chart" role="img" aria-label="Target versus actual sales by store" /></div>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <ul className="space-y-3 text-sm">
          {STORE_BARS.map(([name, meta, pct, color]) => (
            <li key={name}>
              <div className="flex justify-between text-xs"><span className="text-ink">{name}</span><span className="tabular-nums text-muted">{meta}</span></div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={pct} className={`block h-full rounded-full ${color}`} /></div>
            </li>
          ))}
        </ul>
        <div>
          <p className="text-xs font-semibold text-ink">Hourly sales distribution</p>
          <div className="relative mt-2 h-32"><canvas ref={hourlyRef} id="hourly-chart" role="img" aria-label="Orders by hour of day, peak at 7pm" /></div>
        </div>
      </div>
    </Card>
  );
}

/* ---------- Customer insights ---------- */
function MiniRing({ value, color, label, sub, text }: { value: number; color: string; label: string; sub: string; text: string }) {
  return (
    <div>
      <div className="relative mx-auto size-20">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" className="text-line" strokeWidth="10" />
          <RingFill value={value} color={color} width={10} />
        </svg>
        <div className="absolute inset-0 grid place-items-center text-sm font-extrabold tabular-nums text-ink">{text}</div>
      </div>
      <p className="mt-2 text-xs font-semibold text-ink">{label}</p>
      <p className="text-[11px] text-muted">{sub}</p>
    </div>
  );
}

function CustomerInsights() {
  return (
    <Card className="p-5 xl:col-span-5" aria-labelledby="customer-title">
      <h3 id="customer-title" className="card-title text-lg">Customer Insights</h3>
      <p className="text-xs text-muted">Who keeps coming back</p>
      <div className="mt-5 grid grid-cols-3 gap-3 text-center">
        <MiniRing value={38} color="#22D3EE" label="New" sub="62% returning" text="38%" />
        <MiniRing value={68} color="#10B981" label="Retention" sub="90-day rate" text="68%" />
        <div className="flex flex-col items-center justify-center">
          <p className="text-xl font-extrabold tabular-nums text-ink"><Count to={8940} prefix="₹" /></p>
          <p className="mt-2 text-xs font-semibold text-ink">Lifetime value</p>
          <p className="text-[11px] font-semibold text-success">+6.2%</p>
        </div>
      </div>
      <div className="mt-6 rounded-xl border border-line bg-surface-2/60 p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-ink">Loyalty program</p>
          <span className="badge badge-info !px-2 !py-0.5 !text-[10px] normal-case tracking-normal"><Count to={2140} /> members</span>
        </div>
        <div className="mt-3 flex items-center justify-between text-xs text-muted"><span>Active this month</span><span className="font-semibold tabular-nums text-ink">64%</span></div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={64} className="block h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400" /></div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="rounded-lg bg-amber-500/10 py-2"><p className="font-bold tabular-nums text-amber-500">310</p><p className="text-muted">Gold</p></div>
          <div className="rounded-lg bg-slate-400/10 py-2"><p className="font-bold tabular-nums text-slate-400">920</p><p className="text-muted">Silver</p></div>
          <div className="rounded-lg bg-orange-600/10 py-2"><p className="font-bold tabular-nums text-orange-500">910</p><p className="text-muted">Bronze</p></div>
        </div>
      </div>
    </Card>
  );
}

/* ---------- Payment intelligence ---------- */
function PaymentIntelligence() {
  const { canvasRef } = useChart(paymentDonut);
  return (
    <Card className="p-5 xl:col-span-5" aria-labelledby="payment-title">
      <h3 id="payment-title" className="card-title text-lg">Payment Intelligence</h3>
      <p className="text-xs text-muted">How customers pay</p>
      <div className="mt-5 flex items-center gap-5">
        <div className="relative size-36 shrink-0"><canvas ref={canvasRef} id="payment-donut" role="img" aria-label="Payment method distribution" /></div>
        <ul className="grid flex-1 gap-2 text-sm">
          {PAYMENTS.map((p) => (
            <li key={p.label} className="flex items-center justify-between"><span className="flex items-center gap-2 text-ink"><span className={`size-2.5 rounded-full ${p.dot}`} />{p.label}</span><span className="font-semibold tabular-nums">{p.value}%</span></li>
          ))}
        </ul>
      </div>
      <div className="mt-6 space-y-3 text-xs">
        <div><div className="flex justify-between"><span className="text-ink">Successful payments</span><span className="font-semibold tabular-nums text-success">96.4%</span></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={96.4} className="block h-full rounded-full bg-emerald-500" /></div></div>
        <div><div className="flex justify-between"><span className="text-ink">Failed payments</span><span className="font-semibold tabular-nums text-danger">3.6%</span></div><div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={3.6} className="block h-full rounded-full bg-rose-500" /></div></div>
      </div>
    </Card>
  );
}

/* ---------- Refund analytics ---------- */
const REFUND_REASONS = [
  ["Damaged item", 34, "bg-rose-500"],
  ["Wrong item sent", 26, "bg-amber-500"],
  ["Changed mind", 22, "bg-indigo-500"],
  ["Late delivery", 18, "bg-cyan-400"],
] as const;

function RefundAnalytics() {
  return (
    <Card className="p-5 xl:col-span-7" aria-labelledby="refund-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id="refund-title" className="card-title text-lg">Refund Analytics</h3>
          <p className="text-xs text-muted">Why orders come back, and how fast we return the money</p>
        </div>
        <span className="badge badge-warning !px-2 !py-0.5 !text-[10px] normal-case tracking-normal">Watch: damaged items</span>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface-2/60 p-4"><p className="text-xs text-muted">Refund amount</p><p className="mt-1 text-xl font-extrabold tabular-nums text-ink">₹<Count to={42850} /></p></div>
        <div className="rounded-xl border border-line bg-surface-2/60 p-4"><p className="text-xs text-muted">Refunds issued</p><p className="mt-1 text-xl font-extrabold tabular-nums text-ink"><Count to={38} /></p></div>
        <div className="rounded-xl border border-line bg-surface-2/60 p-4"><p className="text-xs text-muted">Avg. time to refund</p><p className="mt-1 text-xl font-extrabold tabular-nums text-ink"><Count to={2.1} decimals={1} /> days</p></div>
      </div>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {REFUND_REASONS.map(([label, pct, color]) => (
          <li key={label}>
            <div className="flex justify-between text-xs"><span className="text-ink">{label}</span><span className="tabular-nums text-muted">{pct}%</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={pct} className={`block h-full rounded-full ${color}`} /></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- Section ---------- */
interface AnalyticsProps {
  loading: boolean;
  spinning: boolean;
  onRefresh: () => void;
}

export default function Analytics({ loading, spinning, onRefresh }: AnalyticsProps) {
  return (
    <section id="analytics" className="relative scroll-mt-24 space-y-5" aria-labelledby="analytics-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary dark:text-primary-light">Analytics</p>
          <h2 id="analytics-title" className="mt-1 text-3xl font-extrabold tracking-tight text-ink">Where the money moves</h2>
          <p className="mt-1 text-sm text-muted">Revenue, sales, orders, customers and payments for the last 30 days.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" icon="ti-download" className="!px-3 !py-2 text-xs" onClick={() => notify.success("Analytics report exported as CSV")}>Export</Button>
          <Button variant="ghost" icon="ti-refresh" className={`!px-3 !py-2 text-xs${spinning ? " is-spinning" : ""}`} onClick={onRefresh}>Refresh</Button>
        </div>
      </div>

      <div className="relative">
        <div className={`skeleton-overlay${loading ? "" : " is-hidden"}`} aria-hidden="true" />
        <div className="grid gap-5 xl:grid-cols-12">
          <RevenueCard />
          <OrderIntelligence />
          <SalesPerformance />
          <CustomerInsights />
          <PaymentIntelligence />
          <RefundAnalytics />
        </div>
      </div>
    </section>
  );
}
