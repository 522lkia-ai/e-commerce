import { useState } from "react";
import { Link } from "react-router-dom";
import { image_path } from "@/environment";
import { all_routes } from "@/routes/all_routes";
import { Bar } from "./Meters";
import { TOP_PRODUCTS } from "./data";

type Metric = "units" | "revenue";

/** Top Products: ranked list with a featured #1, switchable between units and revenue bars. */
export default function TopProducts() {
  const [metric, setMetric] = useState<Metric>("units");
  const first = TOP_PRODUCTS[0];
  const rowCls = (rank: number) => (rank === 1 ? "flex @2xl:hidden" : rank === 5 ? "hidden @2xl:flex" : "flex");

  return (
    <section className="oc @container flex flex-col p-5" aria-labelledby="top-products-title" data-metric={metric}>
      <div className="oc-head flex-wrap">
        <div>
          <h2 id="top-products-title" className="oc-title">Top Products</h2>
          <p className="text-[11px] text-muted">This month · ranked by {metric === "units" ? "units sold" : "revenue"}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="seg" role="group" aria-label="Rank by">
            <button type="button" aria-pressed={metric === "units"} className={metric === "units" ? "is-active" : undefined} onClick={() => setMetric("units")}>Units</button>
            <button type="button" aria-pressed={metric === "revenue"} className={metric === "revenue" ? "is-active" : undefined} onClick={() => setMetric("revenue")}>Revenue</button>
          </div>
          <Link to={all_routes.productPerformance} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
        </div>
      </div>

      <div className="mt-4 grid gap-3 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        {/* featured #1 (wide card only) */}
        <article className="tp-feature group relative isolate hidden flex-col justify-between overflow-hidden rounded-2xl @2xl:flex">
          <img src={`${image_path}/products/${first.img}`} alt="Wireless Earbuds Pro, black, in their charging case" className="tp-feature-img absolute inset-0 -z-10 size-full object-cover" />
          <span className="absolute inset-0 -z-10 bg-gradient-to-t from-[#1f170b]/95 via-[#1f170b]/35 to-transparent" aria-hidden="true" />
          <div className="flex items-start justify-between gap-2">
            <span className="chip chip-solid-gold"><i className="ti ti-crown" />#1 Best seller</span>
            <span className="glass-chip !px-2.5 !py-1 !text-[11px]"><span className="text-amber-500">★</span>4.7 · 2.1k</span>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/70">Audio · AUD-EP-204</p>
            <h3 className="mt-0.5 text-xl font-extrabold leading-tight text-white">{first.name}</h3>
            <p className="mt-1 text-sm font-bold text-amber-300">{first.price}</p>
            <dl className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-white/12 p-2.5 text-white ring-1 ring-white/15 backdrop-blur-md">
              <div><dt className="text-[10px] text-white/65">Sold</dt><dd className="text-sm font-extrabold tabular-nums">{first.units}</dd></div>
              <div><dt className="text-[10px] text-white/65">Revenue</dt><dd className="text-sm font-extrabold tabular-nums">{first.revenue}</dd></div>
              <div><dt className="text-[10px] text-white/65">Trend</dt><dd className="text-sm font-extrabold tabular-nums text-emerald-300">{first.trend}</dd></div>
            </dl>
          </div>
        </article>

        {/* ranked list */}
        <ol className="grid content-start gap-2">
          {TOP_PRODUCTS.map((p) => (
            <li key={p.rank} className={`tp-row tone-${p.tone} ${rowCls(p.rank)}`}>
              <div className="tp-thumb"><img src={`${image_path}/products/${p.img}`} alt={p.alt} /><span className={`tp-rank${p.rank <= 3 ? ` rank-${p.rank}` : ""}`}>{p.rank}</span></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><p className="truncate text-[13px] font-bold text-ink">{p.name}</p><b className="text-[13px] tabular-nums text-ink">{p.price}</b></div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted"><span className="truncate">{p.cat} · <span className="text-amber-500">★</span> {p.rating}</span><span className="chip chip-up !py-0">{p.trend}</span></div>
                <div className="m-units mt-1.5 flex items-center gap-2"><div className="track flex-1"><Bar value={p.unitsBar} replay={metric === "units" ? metric : null} /></div><span className="w-14 text-right text-[10px] font-bold tabular-nums text-ink">{p.units} sold</span></div>
                <div className="m-revenue mt-1.5 flex items-center gap-2"><div className="track flex-1"><Bar value={p.revenueBar} replay={metric === "revenue" ? metric : null} /></div><span className="w-14 text-right text-[10px] font-bold tabular-nums text-ink">{p.revenue}</span></div>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <p className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4 text-[11px] text-muted"><span>Top 5 earned <b className="text-ink">₹37.3L</b> from <b className="text-ink">623</b> units</span><Link to={all_routes.productPerformance} className="oc-link">Full product report<i className="ti ti-arrow-right" /></Link></p>
    </section>
  );
}
