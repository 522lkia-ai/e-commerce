import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { image_path } from "@/environment";
import { all_routes } from "@/routes/all_routes";
import { Bar } from "./Meters";
import { POS_CUSTOMERS, POS_PRODUCTS } from "./data";
import { createPosScene } from "./posScene";

/** Live storefront scene: the POS checkout canvas with the three live stat cards over it. */
export default function StoreScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const [visitors, setVisitors] = useState(1406);
  const [carts, setCarts] = useState(238);
  const [orders, setOrders] = useState(1268);
  const ordersRef = useRef(1268);
  const lastAt = useRef(0);
  const [lastOrder, setLastOrder] = useState("just now");

  // every parcel the scene delivers is one more order
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    lastAt.current = Date.now();
    const scene = createPosScene(canvas, {
      summaryEl: summaryRef.current,
      getOrders: () => ordersRef.current,
      onOrder: () => {
        ordersRef.current += 1;
        setOrders(ordersRef.current);
        lastAt.current = Date.now();
        setLastOrder("just now");
      },
      products: POS_PRODUCTS.map((p) => ({ ...p, image: `${image_path}/${p.image}` })),
      customers: POS_CUSTOMERS.map((c) => ({ ...c, avatar: `${image_path}/${c.avatar}` })),
    });
    return () => scene.destroy();
  }, []);

  // live numbers in the overlay
  useEffect(() => {
    const live = window.setInterval(() => {
      if (document.hidden) return;
      setVisitors((n) => Math.max(0, n + Math.round((Math.random() - 0.4) * 14)));
      setCarts((n) => Math.max(0, n + Math.round((Math.random() - 0.45) * 4)));
    }, 2500);
    const since = window.setInterval(() => {
      const s = Math.round((Date.now() - lastAt.current) / 1000);
      setLastOrder(s < 3 ? "just now" : `${s}s ago`);
    }, 1000);
    return () => { window.clearInterval(live); window.clearInterval(since); };
  }, []);

  return (
    <section className="oc scene rise rise-2 min-h-[28rem] flex-1 sm:min-h-[34rem]" aria-label="Live checkout: a point-of-sale counter scanning items, taking payment and printing receipts">
      <canvas ref={canvasRef} id="store-canvas" data-pos-scene="" aria-hidden="true" />
      <p ref={summaryRef} className="sr-only" data-flow-summary="" />
      <div className="absolute left-4 top-4 flex flex-wrap gap-2">
        <span className="glass-chip"><span className="live-dot" aria-hidden="true" />Store live</span>
        <span className="glass-chip hidden sm:inline-flex"><i className="ti ti-world text-amber-600" />dreams.shop</span>
      </div>
      <Link to={all_routes.websiteBanners} className="glass-chip absolute right-4 top-4 transition hover:-translate-y-0.5">Open storefront<i className="ti ti-arrow-up-right" /></Link>
      <div className="absolute inset-x-4 bottom-4 grid grid-cols-3 gap-2">
        <div className="scene-stat">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5"><span className="oc-ico tone-sage !size-8 !rounded-lg !text-sm"><i className="ti ti-users" /></span><div className="min-w-0"><p className="scene-stat-label">Visitors now</p><p className="text-lg font-extrabold leading-tight tabular-nums text-ink">{visitors.toLocaleString("en-IN")}</p></div></div>
            <span className="chip chip-up hidden sm:inline-flex"><i className="ti ti-trending-up" />8%</span>
          </div>
          <div className="mt-2.5 hidden sm:block">
            <div className="flex h-1.5 gap-0.5 overflow-hidden rounded-full"><Bar value={62} className="h-full rounded-full bg-emerald-600" /><Bar value={38} className="h-full rounded-full bg-sky-600/70" /></div>
            <p className="mt-1.5 flex justify-between text-[10px] text-muted"><span>Mobile <b className="text-ink">62%</b></span><span>Desktop <b className="text-ink">38%</b></span></p>
          </div>
        </div>
        <div className="scene-stat">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5"><span className="oc-ico tone-gold !size-8 !rounded-lg !text-sm"><i className="ti ti-shopping-cart" /></span><div className="min-w-0"><p className="scene-stat-label">Active carts</p><p className="text-lg font-extrabold leading-tight tabular-nums text-ink">{carts.toLocaleString("en-IN")}</p></div></div>
            <span className="chip chip-gold hidden sm:inline-flex">₹4.9L</span>
          </div>
          <div className="mt-2.5 hidden sm:block">
            <div className="track track-gold"><Bar value={41} /></div>
            <p className="mt-1.5 flex justify-between text-[10px] text-muted"><span>Reached checkout <b className="text-ink">41%</b></span><span>Avg. <b className="text-ink">₹2,060</b></span></p>
          </div>
        </div>
        <div className="scene-stat">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5"><span className="oc-ico tone-sky !size-8 !rounded-lg !text-sm"><i className="ti ti-receipt" /></span><div className="min-w-0"><p className="scene-stat-label">Orders today</p><p className="text-lg font-extrabold leading-tight tabular-nums text-ink">{orders.toLocaleString("en-IN")}</p></div></div>
            <span className="chip chip-up hidden sm:inline-flex"><i className="ti ti-trending-up" />12.5%</span>
          </div>
          <div className="mt-2.5 hidden items-end justify-between gap-3 sm:flex">
            <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="h-6 flex-1" aria-hidden="true"><polyline points="0,20 12,17 24,18 36,12 48,14 60,9 72,10 84,5 100,3" fill="none" stroke="#4f86b5" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" /></svg>
            <p className="shrink-0 text-[10px] text-muted">Last order <b className="text-ink">{lastOrder}</b></p>
          </div>
        </div>
      </div>
    </section>
  );
}
