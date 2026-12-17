import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { createHeroCanvas } from "./heroCanvas";
import { HERO_BARS } from "./data";
import { Bar, Count } from "./motion";
import { prefersReducedMotion, useClock } from "./motionHooks";

/** Live shopper counter: a random +/-1 every 4 s, kept between 9 and 24 (paused while the tab is hidden). */
function useLiveCount(initial = 14) {
  const [n, setN] = useState(initial);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      setN((v) => Math.max(9, Math.min(24, v + (Math.random() < 0.5 ? -1 : 1))));
    }, 4000);
    return () => clearInterval(id);
  }, []);
  return n;
}

function scrollToAnalytics(e: React.MouseEvent) {
  e.preventDefault();
  document.getElementById("analytics")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
}

export default function Hero() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { time, date } = useClock();
  const live = useLiveCount();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const hero = createHeroCanvas(canvas);
    return () => hero.destroy();
  }, []);

  return (
    <section className="hero-bg relative isolate overflow-hidden rounded-3xl border border-white/10 text-white" aria-labelledby="hero-title">
      <canvas ref={canvasRef} id="hero-canvas" className="hero-canvas" aria-hidden="true" />
      <span className="hero-orb -left-16 -top-16 size-72 bg-violet-500" aria-hidden="true" />
      <span className="hero-orb -bottom-24 right-1/4 size-80 bg-cyan-400 [animation-delay:-5s]" aria-hidden="true" />

      <div className="relative z-10 grid gap-8 p-6 sm:p-8 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:p-10">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20 backdrop-blur"><i className="ti ti-sparkles text-cyan-300" />Good Morning, Admin!</span>
          <h1 id="hero-title" className="hero-title mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">Your Commerce Universe.</h1>
          <p className="mt-4 max-w-md text-sm text-white/75">Every sale, order and shopper across your stores, live in one place.</p>

          <div className="mt-7 flex flex-wrap items-end gap-x-8 gap-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-white/60">Today's revenue</p>
              <p className="mt-1 text-4xl font-extrabold tabular-nums"><Count to={142860} prefix="₹" /></p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-300"><i className="ti ti-trending-up" />+12.6% vs yesterday</p>
            </div>
            <div className="inline-flex items-center gap-2.5 rounded-full bg-black/25 px-3.5 py-2 text-xs ring-1 ring-white/15 backdrop-blur">
              <span className="live-dot" aria-hidden="true" />
              <span>Live store activity · <b className="tabular-nums">{live}</b> shoppers in store</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#analytics" onClick={scrollToAnalytics} className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-indigo-900 shadow-lg shadow-black/20 transition hover:-translate-y-0.5"><i className="ti ti-chart-area-line" />View Analytics</a>
            <Link to={all_routes.pos} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-2.5 text-sm font-bold ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20"><i className="ti ti-cash-register" />Launch POS Terminal</Link>
          </div>
        </div>

        {/* Revenue + today vs yesterday */}
        <div className="hero-glass rounded-2xl p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Today's performance</p>
              <p className="text-xs text-white/60">{date}</p>
            </div>
            <span className="rounded-lg bg-black/30 px-2.5 py-1 text-xs font-semibold tabular-nums ring-1 ring-white/10">{time}</span>
          </div>

          <svg viewBox="0 0 400 140" className="mt-4 h-36 w-full" role="img" aria-label="Revenue over the last seven hours, trending up">
            <defs>
              <linearGradient id="hero-area" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#22D3EE" stopOpacity="0.45" />
                <stop offset="1" stopColor="#22D3EE" stopOpacity="0" />
              </linearGradient>
            </defs>
            <polygon points="0,110 40,96 80,102 120,76 160,84 200,58 240,66 280,40 320,48 360,24 400,18 400,140 0,140" fill="url(#hero-area)" />
            <polyline className="spark-draw" pathLength="100" points="0,110 40,96 80,102 120,76 160,84 200,58 240,66 280,40 320,48 360,24 400,18" fill="none" stroke="#67E8F9" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          </svg>

          <div className="mt-4 space-y-3 text-xs">
            {HERO_BARS.map((r) => (
              <div key={r.label} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-3">
                <span className="text-white/70">{r.label}</span>
                <div className="space-y-1.5">
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><Bar pct={r.today} className="block h-full rounded-full bg-cyan-300" /></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><Bar pct={r.yesterday} className="block h-full rounded-full bg-white/50" /></div>
                </div>
                <span className="text-right tabular-nums"><b className="text-white">{r.now}</b> <span className="text-white/50">{r.prev}</span></span>
              </div>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-4 text-[11px] text-white/55"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-cyan-300" />Today</span><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-white/50" />Yesterday</span></p>
        </div>
      </div>
    </section>
  );
}
