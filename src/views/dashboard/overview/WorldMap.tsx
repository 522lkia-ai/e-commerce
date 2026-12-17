import { useEffect, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { OTHER_REGIONS, REGIONS } from "./data";
import { MAP_H, MAP_W, loadWorldMap, type MapCountry } from "./worldMapGeo";

const LOW = [242, 213, 149], HIGH = [185, 116, 15]; // #f2d595 -> #b9740f
const mixColor = (t: number) => "rgb(" + LOW.map((v, i) => Math.round(v + (HIGH[i] - v) * t)).join(" ") + ")";
const MAX_SHARE = Math.max(...REGIONS.map((r) => r.share));
const OTHER = new Set(OTHER_REGIONS);
const BY_ID = new Map(REGIONS.map((r) => [r.id, r]));
const label = (id: string, fallbackName?: string) => {
  const d = BY_ID.get(id);
  return d ? `${d.name} · ${d.share}% · ${d.amount}` : (fallbackName ?? "") + (OTHER.has(id) ? " · in other regions" : " · no sales yet");
};

/** "Top Buying Regions": world map shaded by share of sales, linked to the region tiles (hover/focus/click). */
export default function WorldMap() {
  const [countries, setCountries] = useState<MapCountry[]>([]);
  const [hot, setHot] = useState<string | null>(null);
  const [tip, setTip] = useState<{ text: string; left: number; top: number } | null>(null);
  const [pinned, setPinned] = useState(REGIONS[0].id);
  const svgRef = useRef<SVGSVGElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    loadWorldMap().then((c) => { if (live) setCountries(c); }).catch(() => undefined);
    return () => { live = false; };
  }, []);

  /** svg coordinates -> container pixels */
  const place = (text: string, x: number, y: number) => {
    const svg = svgRef.current, host = hostRef.current;
    if (!svg || !host) return;
    const box = svg.getBoundingClientRect(), hb = host.getBoundingClientRect();
    setTip({ text, left: box.left - hb.left + (x / MAP_W) * box.width, top: box.top - hb.top + (y / MAP_H) * box.height });
  };
  const hide = () => { setTip(null); setHot(null); };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const target = (e.target as Element).closest<SVGPathElement>(".wm-country");
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!target || !svg || !ctm) { hide(); return; }
    const pt = svg.createSVGPoint();
    pt.x = e.clientX; pt.y = e.clientY;
    const local = pt.matrixTransform(ctm.inverse());
    const id = target.dataset.id ?? "";
    setHot(id);
    place(label(id, target.dataset.name), local.x, local.y);
  };

  const focusTile = (id: string) => {
    const c = countries.find((x) => x.id === id);
    if (!c) return;
    setHot(id);
    place(label(id), c.point[0], c.point[1]);
  };

  const active = REGIONS.find((r) => r.id === pinned) ?? REGIONS[0];

  return (
    <section className="oc p-5" aria-labelledby="regions-title">
      <div className="oc-head flex-wrap">
        <div>
          <h2 id="regions-title" className="oc-title">Top Buying Regions</h2>
          <p className="text-[11px] text-muted">Share of sales by country · this month</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="chip chip-up"><i className="ti ti-world" />Shipping to 28 countries</span>
          <Link to={all_routes.customerAnalytics} className="oc-link">View all<i className="ti ti-arrow-up-right" /></Link>
        </div>
      </div>
      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-center">
        <div className="wm relative" ref={hostRef}>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            className="block h-auto w-full"
            role="img"
            aria-label="World map shaded by share of sales: India 34%, United States 18%, United Arab Emirates 12%, United Kingdom 10%, Australia 8%, other regions 18%"
            onPointerMove={onMove}
            onPointerLeave={hide}
          >
            <g>
              {countries.map((c, i) => {
                const d = BY_ID.get(c.id);
                const cls = ["wm-country", d ? "is-data" : OTHER.has(c.id) ? "is-other" : "", hot === c.id ? "is-hot" : ""].filter(Boolean).join(" ");
                return <path key={i} d={c.d} className={cls} data-id={c.id} data-name={c.name} style={d ? { fill: mixColor(0.25 + 0.75 * (d.share / MAX_SHARE)) } : undefined} />;
              })}
            </g>
            <g>
              {countries.filter((c) => BY_ID.has(c.id)).map((c) => (
                <g key={c.id}>
                  <circle cx={c.point[0]} cy={c.point[1]} r={9} className="wm-ping" />
                  <circle cx={c.point[0]} cy={c.point[1]} r={4.5} className="wm-dot" />
                </g>
              ))}
            </g>
          </svg>
          <div className="wm-tip" hidden={!tip} style={tip ? { left: tip.left, top: tip.top } : undefined}>{tip?.text}</div>
          <div className="absolute bottom-1 left-1 flex items-center gap-2 text-[10px] font-semibold text-muted"><span>Low</span><span className="wm-scale" aria-hidden="true" /><span>High</span></div>
        </div>
        <div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {REGIONS.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className={`region-tile tone-${r.tone}${pinned === r.id ? " is-active" : ""}${hot === r.id ? " is-hot" : ""}`}
                  onMouseEnter={() => focusTile(r.id)}
                  onFocus={() => focusTile(r.id)}
                  onMouseLeave={hide}
                  onBlur={hide}
                  onClick={() => setPinned(r.id)}
                >
                  <span className="region-code">{r.code}</span>
                  <span className="min-w-0 flex-1 text-left"><span className="block truncate text-xs font-bold text-ink">{r.name}</span><span className="text-[11px] tabular-nums text-muted">{r.amount}</span></span>
                  <b className="text-xs tabular-nums text-ink">{r.share}%</b>
                </button>
              </li>
            ))}
            <li>
              <div className="region-tile tone-muted">
                <span className="region-code"><i className="ti ti-world" /></span>
                <span className="min-w-0 flex-1 text-left"><span className="block truncate text-xs font-bold text-ink">Other regions</span><span className="text-[11px] tabular-nums text-muted">₹12,315</span></span>
                <b className="text-xs tabular-nums text-ink">18%</b>
              </div>
            </li>
          </ul>
          <p className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[11px] text-muted">
            <span>{label(active.id)}</span>
            <span className="chip chip-up"><i className="ti ti-trending-up" />International +14%</span>
          </p>
        </div>
      </div>
    </section>
  );
}
