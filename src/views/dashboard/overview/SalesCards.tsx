import { useState } from "react";
import type { MouseEvent } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { Bar, ColBar, CountUp } from "./Meters";
import { PULSE_DAYS, PULSE_FUTURE, SALES_BARS } from "./data";

/** Total sales headline with the seven-bar mini chart. */
export function TotalSalesCard() {
  return (
    <section className="oc oc-hover rise p-5" aria-labelledby="sales-title">
      <div className="oc-head">
        <div className="flex items-center gap-2.5">
          <span className="oc-ico tone-gold !size-9 !text-base"><i className="ti ti-shopping-bag" /></span>
          <h2 id="sales-title" className="oc-title">Total Sales <span className="text-[11px] font-medium text-muted">(INR)</span></h2>
        </div>
        <Link to={all_routes.salesReports} className="oc-link" aria-label="Open sales report"><i className="ti ti-arrow-up-right text-base" /></Link>
      </div>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-4xl font-extrabold tracking-tight tabular-nums text-ink"><CountUp to={68420} prefix="₹" /></p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted"><span className="chip chip-up"><i className="ti ti-trending-up" />12.5%</span>vs previous period</p>
        </div>
        <div className="flex h-14 w-24 shrink-0 items-end gap-1" aria-hidden="true">
          {SALES_BARS.map((b, i) => <ColBar key={i} value={b.h} className={`w-full rounded-t-md ${b.cls}`} />)}
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4">
        <div><dt className="text-[11px] text-muted">Orders</dt><dd className="mt-0.5 text-sm font-bold tabular-nums text-ink">1,268</dd></div>
        <div><dt className="text-[11px] text-muted">Conversion</dt><dd className="mt-0.5 text-sm font-bold tabular-nums text-ink">3.2%</dd></div>
        <div><dt className="text-[11px] text-muted">Avg. order</dt><dd className="mt-0.5 text-sm font-bold tabular-nums text-ink">₹54</dd></div>
      </dl>
    </section>
  );
}

type Metric = "rev" | "ord";

/** Five levels by quintile, so both metrics use the full colour range. */
function shade(metric: Metric): number[] {
  const values = PULSE_DAYS.map((d) => d[metric]);
  const sorted = values.slice().sort((a, b) => a - b);
  const q = [0.2, 0.4, 0.6, 0.8].map((p) => sorted[Math.floor(p * (sorted.length - 1))]);
  return values.map((v) => q.filter((t) => v > t).length);
}

interface Tip { day: string; detail: string; left: number; top: number }

/** Revenue Pulse: five-week heatmap shaded by revenue or orders, day tooltip, goal pace marker. */
export function RevenuePulseCard() {
  const [metric, setMetric] = useState<Metric>("rev");
  const [levels, setLevels] = useState(() => PULSE_DAYS.map((d) => d.level));
  const [tip, setTip] = useState<Tip | null>(null);

  const choose = (m: Metric) => { setMetric(m); setLevels(shade(m)); };
  const show = (i: number, el: HTMLElement) => {
    const host = el.closest<HTMLElement>("[data-pulse-host]");
    if (!host) return;
    const hb = host.getBoundingClientRect(), r = el.getBoundingClientRect();
    const d = PULSE_DAYS[i];
    setTip({ day: d.day, detail: `₹${d.rev.toLocaleString("en-IN")} · ${d.ord} orders`, left: r.left - hb.left + r.width / 2, top: r.top - hb.top });
  };
  const hide = () => setTip(null);

  return (
    <section className="oc rise rise-1 flex flex-1 flex-col p-5" aria-labelledby="pulse-title" data-pulse="">
      <div className="oc-head flex-wrap">
        <div>
          <h2 id="pulse-title" className="oc-title">Revenue Pulse</h2>
          <p className="text-[11px] text-muted">Every day of the last 5 weeks</p>
        </div>
        <div className="seg" role="group" aria-label="Shade days by">
          <button type="button" aria-pressed={metric === "rev"} className={metric === "rev" ? "is-active" : undefined} onClick={() => choose("rev")}>Revenue</button>
          <button type="button" aria-pressed={metric === "ord"} className={metric === "ord" ? "is-active" : undefined} onClick={() => choose("ord")}>Orders</button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-3xl font-extrabold tracking-tight tabular-nums text-ink">₹18.1L</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted"><span className="chip chip-up"><i className="ti ti-trending-up" />19.9%</span>vs the 5 weeks before</p>
        </div>
        <div className="min-w-[12rem] flex-1 sm:max-w-[16rem]">
          <div className="flex justify-between text-[11px]"><span className="text-muted">November goal</span><span className="tabular-nums text-ink"><b>₹3.8L</b> / ₹20.0L</span></div>
          <div className="pulse-goal mt-1.5"><Bar value={19} /><i data-pace="96" title="On pace for ₹19.2L" style={{ left: "96%" }} /></div>
          <p className="mt-1 text-[10px] text-muted">On pace for <b className="text-ink">₹19.2L</b> · 96% of goal</p>
        </div>
      </div>

      <div className="relative mt-5 flex flex-1 flex-col" data-pulse-host="">
        <div className="hm-head" aria-hidden="true">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d}>{d}</span>)}</div>
        <div className="hm-grid mt-1.5">
          {PULSE_DAYS.map((d, i) => (
            <button
              key={d.day}
              type="button"
              className={`hm-cell lv-${levels[i]}${d.best ? " is-best" : ""}${d.today ? " is-today" : ""}`}
              aria-label={`${d.day}: ₹${d.rev.toLocaleString("en-IN")}, ${d.ord} orders`}
              onMouseEnter={(e: MouseEvent<HTMLButtonElement>) => show(i, e.currentTarget)}
              onFocus={(e) => show(i, e.currentTarget)}
              onMouseLeave={hide}
              onBlur={hide}
            >
              <i>{d.label}</i>{d.month && <em>{d.month}</em>}
            </button>
          ))}
          {PULSE_FUTURE.map((n) => <span key={n} className="hm-cell is-future" aria-hidden="true"><i>{n}</i></span>)}
        </div>
        <div className="hm-tip" hidden={!tip} style={tip ? { left: tip.left, top: tip.top } : undefined}>{tip && <><b>{tip.day}</b><span>{tip.detail}</span></>}</div>
        <div className="mt-2.5 flex items-center justify-between text-[10px] text-muted">
          <span className="flex items-center gap-1.5"><span>Less</span><span className="hm-key lv-0" /><span className="hm-key lv-1" /><span className="hm-key lv-2" /><span className="hm-key lv-3" /><span className="hm-key lv-4" /><span>More</span></span>
          <span><span className="text-amber-600">★</span> best day · <span className="hm-key is-today-key" /> today</span>
        </div>
      </div>
    </section>
  );
}
