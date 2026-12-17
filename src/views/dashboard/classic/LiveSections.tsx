import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { image_path } from "@/environment";
import { notify } from "@/core/ui/feedback";
import { all_routes } from "@/routes/all_routes";
import Card from "@/components/ui/Card";
import { FEED, INITIAL_FEED, POS_CUSTOMERS, POS_ORDERS, POS_PRODUCTS, type FeedEvent } from "./data";
import { createPosScene, type PosSceneOptions } from "./posScene";
import { useClock } from "./motionHooks";

/* ================= Live checkout canvas ================= */
export function LiveCheckout() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const opts = useMemo<PosSceneOptions>(
    () => ({
      bottom: 22,
      products: POS_PRODUCTS.map((p) => ({ ...p, image: `${image_path}/products/${p.image}` })),
      customers: POS_CUSTOMERS.map((c) => ({ ...c, avatar: `${image_path}/avatar/${c.avatar}` })),
      orders: POS_ORDERS.map((o) => ({ ...o, avatar: `${image_path}/avatar/${o.avatar}` })),
    }),
    [],
  );
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scene = createPosScene(canvas, opts);
    return () => scene.destroy();
  }, [opts]);

  return (
    <section className="pos-stage relative min-h-[28rem] overflow-hidden rounded-3xl border border-line" aria-label="Live checkout: a point-of-sale counter scanning items, taking payment and printing receipts">
      <canvas ref={canvasRef} id="pos-canvas" aria-hidden="true" />
      <p className="sr-only" data-flow-summary />
      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
        <span className="glass-chip"><span className="live-dot" aria-hidden="true" />Register 01 · live</span>
        <span className="glass-chip hidden sm:inline-flex"><i className="ti ti-building-store text-primary" />Main store</span>
      </div>
      <Link to={all_routes.pos} className="glass-chip absolute right-4 top-4 transition hover:-translate-y-0.5 max-sm:left-4 max-sm:right-auto max-sm:top-14">Launch POS terminal<i className="ti ti-arrow-up-right" /></Link>
    </section>
  );
}

/* ================= POS terminal widget ================= */
const DRAWER_STATS = [
  ["Cash in drawer", "₹18,420"],
  ["Today's POS sales", "₹96,310"],
  ["Transactions", "42"],
] as const;

export function PosTerminalWidget() {
  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-white/10 bg-[#0b1020] p-5 text-white shadow-xl shadow-indigo-900/20 xl:col-span-7" aria-labelledby="pos-title">
      <span className="hero-orb -right-20 -top-20 size-64 bg-indigo-500" aria-hidden="true" />
      <div className="relative grid gap-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-center">
        {/* animated terminal illustration */}
        <div className="mx-auto w-full max-w-[14rem]">
          <svg viewBox="0 0 200 230" className="h-auto w-full" role="img" aria-label="Animated point-of-sale terminal printing a receipt">
            <defs>
              <linearGradient id="pos-body" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#312e81" />
                <stop offset="1" stopColor="#1e1b4b" />
              </linearGradient>
            </defs>
            <rect x="34" y="8" width="132" height="54" rx="10" fill="#0f172a" stroke="#6366F1" strokeOpacity="0.5" strokeWidth="2" />
            <g className="receipt">
              <rect x="62" y="0" width="76" height="34" rx="2" fill="#f8fafc" />
              <rect x="70" y="8" width="50" height="3" rx="1.5" fill="#94a3b8" />
              <rect x="70" y="15" width="60" height="3" rx="1.5" fill="#cbd5e1" />
              <rect x="70" y="22" width="38" height="3" rx="1.5" fill="#22D3EE" />
            </g>
            <rect x="50" y="22" width="100" height="26" rx="4" fill="#020617" />
            <rect x="58" y="29" width="44" height="4" rx="2" fill="#22D3EE" className="screen-blink" />
            <rect x="58" y="37" width="72" height="3" rx="1.5" fill="#64748b" />
            <rect x="28" y="72" width="144" height="150" rx="18" fill="url(#pos-body)" stroke="#818CF8" strokeOpacity="0.35" />
            <g fill="#e0e7ff" fillOpacity="0.85">
              <rect x="50" y="90" width="20" height="16" rx="4" /><rect x="90" y="90" width="20" height="16" rx="4" /><rect x="130" y="90" width="20" height="16" rx="4" />
              <rect x="50" y="116" width="20" height="16" rx="4" /><rect x="90" y="116" width="20" height="16" rx="4" /><rect x="130" y="116" width="20" height="16" rx="4" />
              <rect x="50" y="142" width="20" height="16" rx="4" /><rect x="90" y="142" width="20" height="16" rx="4" /><rect x="130" y="142" width="20" height="16" rx="4" fill="#10B981" />
            </g>
            <rect x="50" y="170" width="100" height="36" rx="8" fill="#6366F1" />
            <text x="100" y="193" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" fontFamily="Google Sans Flex, sans-serif">PAY ₹</text>
          </svg>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge badge-success !bg-emerald-400/20 !text-emerald-300 !px-2 !py-0.5 !text-[10px] normal-case tracking-normal"><span className="size-1.5 rounded-full bg-emerald-300" />Register open</span>
            <span className="text-xs text-white/60">Register 1 · Shift 2</span>
          </div>
          <h2 id="pos-title" className="mt-2 text-xl font-bold">Live POS Terminal</h2>
          <p className="text-xs text-white/60">Cashier: <b className="text-white">Priya Nair</b> · Store: Downtown</p>

          <dl className="mt-4 grid grid-cols-2 gap-3">
            {DRAWER_STATS.map(([label, value]) => (
              <div key={label} className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10"><dt className="text-[11px] text-white/60">{label}</dt><dd className="mt-0.5 text-lg font-bold tabular-nums">{value}</dd></div>
            ))}
            <div className="rounded-xl bg-white/5 p-3 ring-1 ring-white/10"><dt className="text-[11px] text-white/60">Held orders</dt><dd className="mt-0.5 flex items-center gap-2 text-lg font-bold tabular-nums">3 <span className="badge badge-warning !px-2 !py-0 !text-[10px] normal-case tracking-normal">Waiting</span></dd></div>
          </dl>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link to={all_routes.pos} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2.5 text-sm font-bold shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5"><i className="ti ti-shopping-cart-plus" />Start New Sale</Link>
            <Link to={all_routes.pos} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold ring-1 ring-white/20 transition hover:bg-white/20"><i className="ti ti-history" />Resume Held Order</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ================= Live activity feed ================= */
interface FeedRow extends FeedEvent {
  key: number;
  fresh: boolean;
}

function FeedItem({ row }: { row: FeedRow }) {
  const [entered, setEntered] = useState(!row.fresh);
  useEffect(() => {
    if (entered) return;
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [entered]);
  return (
    <li className={`feed-item${entered ? " is-in" : ""} flex items-start gap-3 py-3`}>
      <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${row.tone}`}><i className={`ti ${row.icon}`} /></span>
      <div className="min-w-0 flex-1"><p className="text-sm text-ink">{row.before}<b>{row.bold}</b>{row.after}</p><p className="text-xs text-muted">{row.when ?? "just now"}</p></div>
    </li>
  );
}

export function LiveActivity() {
  const { time } = useClock();
  const [rows, setRows] = useState<FeedRow[]>(() => INITIAL_FEED.map((e, i) => ({ ...e, key: -i - 1, fresh: false })));
  const counter = useRef(0);

  // a new event is prepended every 6.5 s (paused while the tab is hidden); sales also toast
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      const item = FEED[counter.current % FEED.length];
      const key = counter.current++;
      setRows((r) => [{ ...item, key, fresh: true }, ...r].slice(0, 6));
      if (item.sale) notify.success("New sale recorded");
    }, 6500);
    return () => clearInterval(id);
  }, []);

  return (
    <Card className="relative overflow-hidden p-5 xl:col-span-5" aria-labelledby="feed-title">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2"><span className="live-dot" aria-hidden="true" /><h2 id="feed-title" className="card-title text-lg">Live Activity</h2></div>
          <p className="mt-0.5 text-xs text-muted">{time}</p>
        </div>
        <Link to={all_routes.activityLogs} className="text-xs font-semibold text-primary dark:text-primary-light">All activity</Link>
      </div>
      <ul className="mt-4 divide-y divide-line" aria-live="polite">
        {rows.map((row) => <FeedItem key={row.key} row={row} />)}
      </ul>
    </Card>
  );
}
