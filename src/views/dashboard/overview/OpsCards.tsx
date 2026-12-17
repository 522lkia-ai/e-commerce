import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { Bar } from "./Meters";
import { FULFILMENT, SHIPMENTS } from "./data";

export function FulfilmentCard() {
  return (
    <section className="oc rise p-5" aria-labelledby="fulfil-title">
      <div className="oc-head">
        <h2 id="fulfil-title" className="oc-title">Order Fulfilment</h2>
        <Link to={all_routes.orders} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
      </div>
      <ul className="mt-4 space-y-2">
        {FULFILMENT.map((f) => (
          <li key={f.label} className={`row-tint tone-${f.tone} px-3 py-2.5`}>
            <div className="flex items-center gap-2.5 text-xs"><i className={`ti ${f.icon}`} /><span className="flex-1 font-semibold text-ink">{f.label}</span><b className="tabular-nums text-ink">{f.value}</b></div>
            <div className="track mt-2"><Bar value={f.bar} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LiveShipmentsCard() {
  return (
    <section className="oc rise rise-1 flex flex-1 flex-col p-5" aria-labelledby="ship-title">
      <div className="oc-head">
        <h2 id="ship-title" className="oc-title flex items-center gap-2"><span className="live-dot" aria-hidden="true" />Live Shipments</h2>
        <Link to={all_routes.shipmentTracking} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
      </div>
      {/* rows share the card's height, so the card never ends in blank space */}
      <ul className="mt-4 grid flex-1 auto-rows-fr gap-2">
        {SHIPMENTS.map((s) => (
          <li key={s.id} className={`row-tint tone-${s.tone} flex items-center gap-3 px-3 py-2.5`}>
            <i className={`ti ${s.icon}`} />
            <div className="min-w-0 flex-1"><p className="text-xs font-bold tabular-nums text-ink">{s.id}</p><span className={`chip ${s.chip} mt-1`}>{s.status}</span></div>
            <span className="text-[11px] text-muted">{s.ago}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
