import type { BadgeTone } from "@/components/ui/Badge";
import { Bar, Count, RingFill, VBar } from "./motion";

/** Small trend badge: the source tunes the shared `.badge` with important modifiers. */
function Trend({ tone = "success", children, className = "" }: { tone?: BadgeTone; children: React.ReactNode; className?: string }) {
  return <span className={`badge badge-${tone} !px-2 !py-0.5 !text-[10px] normal-case tracking-normal ${className}`.trim()}><i className="ti ti-trending-up" />{children}</span>;
}

const NET_BARS = [[40, "bg-cyan-400/30"], [55, "bg-cyan-400/30"], [48, "bg-cyan-400/30"], [66, "bg-cyan-400/40"], [60, "bg-cyan-400/50"], [78, "bg-cyan-400/60"], [100, "bg-cyan-400"]] as const;
const CUSTOMER_BARS = [[45, "bg-violet-500/30"], [62, "bg-violet-500/30"], [50, "bg-violet-500/40"], [70, "bg-violet-500/50"], [66, "bg-violet-500/60"], [84, "bg-violet-500/80"], [100, "bg-violet-500"]] as const;
const INVENTORY = [
  ["Electronics", "₹11,94,900 · 42%", 42, "bg-indigo-500"],
  ["Fashion", "₹6,82,800 · 24%", 24, "bg-violet-500"],
  ["Home & Kitchen", "₹5,12,100 · 18%", 18, "bg-cyan-400"],
  ["Sports", "₹2,84,500 · 10%", 10, "bg-emerald-500"],
] as const;

export default function KpiBento({ loading }: { loading: boolean }) {
  return (
    <section className="relative" aria-label="Key performance indicators">
      <div className={`skeleton-overlay${loading ? "" : " is-hidden"}`} aria-hidden="true" />
      <div className="grid grid-cols-12 gap-4">

        {/* Gross sales: the feature card */}
        <article className="kpi col-span-12 border border-line bg-surface p-5 md:col-span-6 xl:col-span-5">
          <span className="kpi-glow bg-indigo-500" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="kpi-icon grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-xl text-white shadow-lg shadow-indigo-500/30"><i className="ti ti-chart-area-line" /></span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Gross Sales</p>
                <p className="text-xs text-muted">Last 30 days</p>
              </div>
            </div>
            <Trend>+12.4%</Trend>
          </div>
          <p className="mt-5 text-4xl font-extrabold tabular-nums tracking-tight text-ink"><Count to={1285640} prefix="₹" /></p>
          <p className="mt-1 text-xs text-muted">vs <span className="font-semibold text-ink">₹11,43,020</span> in the previous 30 days</p>
          <svg viewBox="0 0 400 90" preserveAspectRatio="none" className="mt-4 h-24 w-full" aria-hidden="true">
            <defs>
              <linearGradient id="kpi-gross" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#6366F1" stopOpacity="0.35" />
                <stop offset="1" stopColor="#6366F1" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points="0,70 50,60 100,66 150,48 200,54 250,36 300,42 350,24 400,20 400,90 0,90" fill="url(#kpi-gross)" />
            <polyline className="spark-draw" pathLength="100" points="0,70 50,60 100,66 150,48 200,54 250,36 300,42 350,24 400,20" fill="none" stroke="#6366F1" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </article>

        {/* Net revenue */}
        <article className="kpi col-span-12 border border-line bg-surface p-5 md:col-span-6 xl:col-span-3">
          <div className="flex items-start justify-between gap-2">
            <span className="kpi-icon grid size-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 text-lg text-white shadow-lg shadow-cyan-500/25"><i className="ti ti-wallet" /></span>
            <Trend>+9.8%</Trend>
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted">Net Revenue</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-ink"><Count to={1042850} prefix="₹" /></p>
          <p className="mt-1 text-xs text-muted">After refunds and discounts</p>
          <div className="mt-4 flex h-12 items-end gap-1.5" aria-hidden="true">
            {NET_BARS.map(([h, c], i) => <VBar key={i} pct={h} className={`w-full rounded-t ${c}`} />)}
          </div>
        </article>

        {/* Conversion ring */}
        <article className="kpi col-span-6 border border-line bg-surface p-5 xl:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Conversion</p>
          <div className="relative mx-auto mt-3 size-24">
            <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
              <circle cx="50" cy="50" r="40" fill="none" stroke="currentColor" className="text-line" strokeWidth="9" />
              <RingFill value={60.6} color="#8B5CF6" width={9} />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <p className="text-base font-extrabold tabular-nums text-ink"><Count to={4.85} decimals={2} suffix="%" /></p>
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-muted">Target 8% · <span className="font-semibold text-success">+0.44 pts</span></p>
        </article>

        {/* Pending orders */}
        <article className="kpi col-span-6 border border-line bg-surface p-5 xl:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Pending Orders</p>
          <p className="mt-3 text-3xl font-extrabold tabular-nums text-ink"><Count to={126} /></p>
          <p className="mt-1 text-xs text-muted">Awaiting fulfilment</p>
          <div className="mt-5 flex h-2 w-full gap-1 overflow-hidden rounded-full" aria-hidden="true">
            <Bar pct={14} className="h-full rounded-full bg-rose-500" />
            <Bar pct={59} className="h-full rounded-full bg-amber-400" />
            <Bar pct={27} className="h-full rounded-full bg-indigo-400" />
          </div>
          <ul className="mt-3 space-y-1 text-[11px] text-muted">
            <li className="flex justify-between"><span>Rush</span><span className="tabular-nums">18</span></li>
            <li className="flex justify-between"><span>Standard</span><span className="tabular-nums">74</span></li>
            <li className="flex justify-between"><span>Scheduled</span><span className="tabular-nums">34</span></li>
          </ul>
        </article>

        {/* Total orders */}
        <article className="kpi col-span-12 border border-line bg-surface p-5 sm:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Total Orders</p>
            <Trend>+7.6%</Trend>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums text-ink"><Count to={3842} /></p>
          <p className="mt-1 text-xs text-muted">2,812 completed · 540 processing</p>
          <svg viewBox="0 0 200 50" preserveAspectRatio="none" className="mt-3 h-12 w-full" aria-hidden="true">
            <polyline className="spark-draw" pathLength="100" points="0,38 25,30 50,34 75,22 100,26 125,16 150,20 175,10 200,8" fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
        </article>

        {/* AOV */}
        <article className="kpi col-span-12 border border-line bg-surface p-5 sm:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Avg. Order Value</p>
            <Trend>+4.1%</Trend>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums text-ink"><Count to={3345} prefix="₹" /></p>
          <p className="mt-1 text-xs text-muted">vs ₹3,212 last period</p>
          <div className="mt-4 flex items-center gap-2 text-[11px] text-muted"><span className="badge badge-info !px-2 !py-0.5 !text-[10px]">Cart size 2.4</span><span className="badge badge-muted !px-2 !py-0.5 !text-[10px]">Per visit</span></div>
        </article>

        {/* Gross profit */}
        <article className="kpi col-span-12 border border-line bg-surface p-5 sm:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Gross Profit</p>
            <Trend>+15.2%</Trend>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums text-ink"><Count to={425680} prefix="₹" /></p>
          <div className="mt-4 flex items-center justify-between text-xs text-muted"><span>Margin</span><span className="font-semibold tabular-nums text-ink">40.8%</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={41} className="block h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400" /></div>
        </article>

        {/* Refund amount */}
        <article className="kpi col-span-12 border border-line bg-surface p-5 sm:col-span-6 xl:col-span-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Refund Amount</p>
            <Trend tone="danger">+2.1%</Trend>
          </div>
          <p className="mt-3 text-3xl font-extrabold tabular-nums text-ink"><Count to={42850} prefix="₹" /></p>
          <div className="mt-4 flex items-center justify-between text-xs text-muted"><span>Of gross sales</span><span className="font-semibold tabular-nums text-ink">3.3%</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={33} className="block h-full rounded-full bg-rose-500" /></div>
        </article>

        {/* Active customers */}
        <article className="kpi col-span-12 border border-line bg-surface p-5 md:col-span-6 xl:col-span-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Active Customers</p>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-ink"><Count to={8420} /></p>
              <p className="mt-1 text-xs text-muted">Purchased in the last 90 days</p>
            </div>
            <Trend>+5.3%</Trend>
          </div>
          <div className="mt-5 flex h-16 items-end gap-2" aria-hidden="true">
            {CUSTOMER_BARS.map(([h, c], i) => <VBar key={i} pct={h} className={`w-full rounded-md ${c}`} />)}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted"><span>Mon</span><span>Sun</span></div>
        </article>

        {/* Inventory valuation: wide */}
        <article className="kpi col-span-12 border border-line bg-surface p-5 md:col-span-6 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="kpi-icon grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-xl text-white shadow-lg shadow-amber-500/30"><i className="ti ti-building-warehouse" /></span>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">Inventory Valuation</p>
              </div>
              <p className="mt-4 text-4xl font-extrabold tabular-nums tracking-tight text-ink"><Count to={2845000} prefix="₹" /></p>
              <p className="mt-1 text-xs text-muted">At cost, across 1,850 products</p>
            </div>
            <span className="badge badge-info !px-2.5 !py-1 !text-[10px] normal-case tracking-normal"><i className="ti ti-calendar-stats" />Updated 10 min ago</span>
          </div>
          <ul className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
            {INVENTORY.map(([label, meta, pct, color]) => (
              <li key={label}>
                <div className="flex justify-between text-xs"><span className="text-ink">{label}</span><span className="tabular-nums text-muted">{meta}</span></div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={pct} className={`block h-full rounded-full ${color}`} /></div>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
