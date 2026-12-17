import { Link } from "react-router-dom";
import { image_path } from "@/environment";
import { notify } from "@/core/ui/feedback";
import { all_routes } from "@/routes/all_routes";
import { Bar } from "./Meters";
import { CAMPAIGNS, FUNNEL, SEGMENTS, SEGMENT_BARS, TOP_CUSTOMERS } from "./data";

export function FunnelCard() {
  return (
    <section className="oc flex flex-col p-5" aria-labelledby="funnel-title">
      <div className="oc-head">
        <h2 id="funnel-title" className="oc-title">Sales Funnel</h2>
        <span className="chip chip-up">3.2% converts</span>
      </div>
      <ol className="mt-4 space-y-3">
        {FUNNEL.map((f) => (
          <li key={f.label}>
            <div className="flex justify-between text-xs"><span className="font-semibold text-ink">{f.label}</span><span className="tabular-nums text-muted">{f.value}</span></div>
            <div className="mt-1.5 flex justify-center"><Bar value={f.bar} className={`block h-6 rounded-lg bg-gradient-to-r ${f.cls}`} /></div>
          </li>
        ))}
      </ol>
      <p className="row-tint tone-clay mt-auto flex items-center gap-2 px-3 py-2.5 text-[11px] text-ink"><i className="ti ti-target-arrow text-orange-700" /><span>Biggest drop: <b>product view → cart</b> (−71%). Try bundle offers.</span></p>
    </section>
  );
}

export function SegmentsCard() {
  return (
    <section className="oc flex flex-col p-5" aria-labelledby="segments-title">
      <div className="oc-head">
        <h2 id="segments-title" className="oc-title">Customer Segments</h2>
        <Link to={all_routes.customerGroups} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
      </div>
      <div className="mt-4 flex h-2.5 gap-1 overflow-hidden rounded-full" aria-hidden="true">
        {SEGMENT_BARS.map((b) => <Bar key={b.cls} value={b.v} className={`h-full rounded-full ${b.cls}`} />)}
      </div>
      <ul className="mt-4 space-y-2">
        {SEGMENTS.map((s) => (
          <li key={s.name} className={`row-tint tone-${s.tone} flex items-center gap-3 p-2.5`}>
            <span className="oc-ico !size-9"><i className={`ti ${s.icon}`} /></span>
            <div className="min-w-0 flex-1"><p className="text-xs font-bold text-ink">{s.name}</p><p className="text-[11px] text-muted">{s.note}</p></div>
            <div className="text-right"><b className="block text-xs tabular-nums text-ink">{s.count}</b><span className="text-[10px] text-muted">{s.share}</span></div>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-primary mt-auto w-full !py-2.5 text-xs" onClick={() => notify.success("Win-back campaign drafted for 640 at-risk customers")}><i className="ti ti-send" />Win back at-risk customers</button>
    </section>
  );
}

export function CampaignsCard() {
  return (
    <section className="oc flex flex-col p-5" aria-labelledby="campaign-title">
      <div className="oc-head">
        <h2 id="campaign-title" className="oc-title">Campaign Performance</h2>
        <Link to={all_routes.campaigns} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
      </div>
      <ul className="mt-4 space-y-2.5">
        {CAMPAIGNS.map((c) => (
          <li key={c.name} className={`row-tint tone-${c.tone} p-3`}>
            <div className="flex items-center gap-2.5"><span className="oc-ico !size-8 !text-sm"><i className={`ti ${c.icon}`} /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{c.name}</p><p className="text-[10px] text-muted">{c.note}</p></div><span className={`chip ${c.chip}`}>{c.status}</span></div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
              {c.stats.map(([k, v, cls]) => <div key={k}><p className="text-muted">{k}</p><b className={`tabular-nums ${cls || "text-ink"}`}>{v}</b></div>)}
            </div>
            <div className="track mt-2.5"><Bar value={c.bar} /></div>
          </li>
        ))}
      </ul>
      <p className="mt-auto pt-3 text-[11px] text-muted">Bars show budget used.</p>
    </section>
  );
}

export function TopCustomersCard() {
  return (
    <section className="oc flex flex-col p-5" aria-labelledby="top-customers-title">
      <div className="oc-head">
        <h2 id="top-customers-title" className="oc-title">Top Customers</h2>
        <Link to={all_routes.customers} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
      </div>
      <ul className="mt-4 space-y-2">
        {TOP_CUSTOMERS.map((c) => (
          <li key={c.name} className={`row-tint tone-${c.tone} flex items-center gap-3 p-2.5`}>
            <span className={`grid size-5 place-items-center rounded-full text-[10px] font-bold ${c.rankCls}`}>{c.rank}</span>
            <img src={`${image_path}/avatar/${c.avatar}`} alt="" className="size-9 rounded-xl object-cover" />
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{c.name}</p><p className="text-[11px] text-muted">{c.note}</p></div>
            <div className="text-right"><b className="block text-xs tabular-nums text-ink">{c.spend}</b><span className={`chip ${c.chip} !text-[9px]`}>{c.badge}</span></div>
          </li>
        ))}
      </ul>
      <p className="mt-auto pt-3 text-[11px] text-muted">Top 5 spend <b className="text-ink">₹3.2L</b> · 4.7% of revenue</p>
    </section>
  );
}
