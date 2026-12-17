import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { image_path } from "@/environment";
import { all_routes } from "@/routes/all_routes";
import { Ring } from "./Meters";

const clockText = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

/** Greeting, date, live clock and the store-health strip. */
export default function WelcomeCard() {
  const [now] = useState(() => new Date());
  const hour = now.getHours();
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const date = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const [clock, setClock] = useState(clockText);

  useEffect(() => {
    const id = window.setInterval(() => setClock(clockText()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="oc welcome rise rise-1 overflow-hidden p-5" aria-labelledby="welcome-title">
      <span className="welcome-orb" aria-hidden="true" />
      <div className="relative flex flex-wrap items-center gap-4">
        <div className="relative shrink-0">
          <img src={`${image_path}/avatar/avatar-01.jpg`} alt="" className="size-14 rounded-2xl object-cover ring-2 ring-amber-300 ring-offset-2 ring-offset-surface" />
          <span className="absolute -bottom-1 -right-1 size-4 rounded-full bg-emerald-500 ring-2 ring-surface" title="Online" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="oc-eyebrow">{date}</p>
          <h1 id="welcome-title" className="mt-0.5 text-2xl font-extrabold tracking-tight text-ink">Good {part}, <span className="gold-text">Admin</span></h1>
          <p className="mt-0.5 text-xs text-muted">Your store is live and selling. Here&apos;s today at a glance.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="glass-chip whitespace-nowrap tabular-nums"><i className="ti ti-clock text-amber-600" /><span>{clock}</span></span>
          <Link to={all_routes.salesReports} className="btn-primary !rounded-xl !px-3.5 !py-2 font-bold shadow-lg shadow-primary/25">Today&apos;s report<i className="ti ti-arrow-right" /></Link>
        </div>
      </div>
      <div className="relative mt-4 grid gap-3 rounded-2xl border border-line bg-surface/70 p-3 backdrop-blur sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex items-center gap-3 sm:border-r sm:border-line sm:pr-4">
          <div className="relative size-12 shrink-0">
            <svg viewBox="0 0 48 48" className="size-full -rotate-90" aria-hidden="true">
              <circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" className="text-line" strokeWidth="5" />
              <Ring value={94} c={119.38} />
            </svg>
            <span className="absolute inset-0 grid place-items-center text-xs font-extrabold tabular-nums text-ink">94</span>
          </div>
          <div>
            <p className="text-sm font-bold text-ink">Store health</p>
            <p className="text-[11px] text-muted">2 of 3 checks clear</p>
          </div>
        </div>
        <ul className="grid grid-cols-3 gap-2 text-[11px]">
          <li className="health-item tone-sage"><i className="ti ti-credit-card" /><span className="min-w-0"><span className="block truncate text-muted">Payments</span><b className="text-ink">Healthy</b></span></li>
          <li className="health-item tone-sky"><i className="ti ti-truck-delivery" /><span className="min-w-0"><span className="block truncate text-muted">Shipping</span><b className="text-ink">On time</b></span></li>
          <li><Link to={`${all_routes.inventory}?state=low`} className="health-item tone-clay"><i className="ti ti-alert-triangle" /><span className="min-w-0"><span className="block truncate text-muted">Inventory</span><b className="text-ink">4 low</b></span></Link></li>
        </ul>
      </div>
    </section>
  );
}
