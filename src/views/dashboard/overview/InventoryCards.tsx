import { Link } from "react-router-dom";
import { image_path } from "@/environment";
import { notify } from "@/core/ui/feedback";
import { all_routes } from "@/routes/all_routes";
import { ABANDONED, EXPIRING, STOCK_MOVES } from "./data";

export function StockMovementCard() {
  return (
    <section className="oc flex flex-col p-5" aria-labelledby="movement-title">
      <div className="oc-head">
        <h2 id="movement-title" className="oc-title">Stock Movement</h2>
        <Link to={all_routes.inventory} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
      </div>
      <ol className="timeline mt-4">
        {STOCK_MOVES.map((m, i) => (
          <li key={i} className={`tone-${m.tone}`}>
            <span className="oc-ico !size-8 !text-sm"><i className={`ti ${m.icon}`} /></span>
            <div className="min-w-0 flex-1"><p className="text-xs text-ink"><b>{m.strong}</b>{m.text}</p><p className="text-[10px] text-muted">{m.note}</p></div>
          </li>
        ))}
      </ol>
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
        <div><dt className="text-[10px] text-muted">Stock in</dt><dd className="text-sm font-extrabold tabular-nums text-emerald-600">+180</dd></div>
        <div><dt className="text-[10px] text-muted">Stock out</dt><dd className="text-sm font-extrabold tabular-nums text-orange-700">−45</dd></div>
        <div><dt className="text-[10px] text-muted">Transfers</dt><dd className="text-sm font-extrabold tabular-nums text-ink">30</dd></div>
      </dl>
    </section>
  );
}

export function ExpiringCard() {
  return (
    <section className="oc flex flex-col p-5" aria-labelledby="expiring-title">
      <div className="oc-head">
        <h2 id="expiring-title" className="oc-title">Expiring Products</h2>
        <span className="chip chip-down">4 batches</span>
      </div>
      <ul className="mt-4 space-y-2">
        {EXPIRING.map((e) => (
          <li key={e.name} className={`row-tint tone-${e.tone} flex items-center gap-3 px-3 py-2.5`}>
            <span className="oc-ico !size-8 !text-sm"><i className={`ti ${e.icon}`} /></span>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{e.name}</p><p className="text-[10px] text-muted">{e.note}</p></div>
            <span className={`chip ${e.chip}`}>{e.days}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-primary mt-auto w-full !py-2.5 text-xs" onClick={() => notify.success("Clearance discount of 25% created for 4 batches")}><i className="ti ti-discount" />Create clearance discount</button>
    </section>
  );
}

export function AbandonedCartsCard() {
  return (
    <section className="oc flex flex-col p-5 md:col-span-2 2xl:col-span-1" aria-labelledby="abandoned-title">
      <div className="oc-head">
        <h2 id="abandoned-title" className="oc-title">Abandoned Carts</h2>
        <Link to={all_routes.emailMarketing} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="row-tint tone-clay py-2.5"><p className="text-[10px] text-muted">Abandoned</p><p className="text-sm font-extrabold tabular-nums text-ink">186</p></div>
        <div className="row-tint tone-sage py-2.5"><p className="text-[10px] text-muted">Recovered</p><p className="text-sm font-extrabold tabular-nums text-ink">41 · 22%</p></div>
        <div className="row-tint tone-gold py-2.5"><p className="text-[10px] text-muted">Value at risk</p><p className="text-sm font-extrabold tabular-nums text-ink">₹3.9L</p></div>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {ABANDONED.map((a) => (
          <li key={a.name} className="flex items-center gap-3 py-2.5">
            <img src={`${image_path}/avatar/${a.avatar}`} alt="" className="size-8 rounded-full object-cover" />
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{a.name} · {a.amount}</p><p className="text-[10px] text-muted">{a.note}</p></div>
            <button type="button" className="chip chip-gold transition hover:brightness-95" onClick={() => notify.info(`Reminder sent to ${a.name}`, undefined, { icon: "ti-circle-check" })}><i className="ti ti-send" />Remind</button>
          </li>
        ))}
      </ul>
      <button type="button" className="btn-primary mt-auto w-full !py-2.5 text-xs" onClick={() => notify.success("Recovery emails queued for 186 carts")}><i className="ti ti-mail" />Send recovery emails to all</button>
    </section>
  );
}
