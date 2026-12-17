import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { FulfilmentCard, LiveShipmentsCard } from "./OpsCards";
import { AbandonedCartsCard, ExpiringCard, StockMovementCard } from "./InventoryCards";
import { CampaignsCard, FunnelCard, SegmentsCard, TopCustomersCard } from "./InsightCards";
import PageLoader from "./PageLoader";
import { ReadyContext, loaderStillNeeded } from "./ready";
import { RevenuePulseCard, TotalSalesCard } from "./SalesCards";
import StoreScene from "./StoreScene";
import TopProducts from "./TopProducts";
import WelcomeCard from "./WelcomeCard";
import WorldMap from "./WorldMap";

/** Overview dashboard (template: index.html). */
export default function Overview() {
  const [loading] = useState(loaderStillNeeded);
  const [ready, setReady] = useState(!loading);
  const done = useCallback(() => { setReady(true); }, []);

  // no loader (page opened more than 5 s ago): reveal straight away, as the template's `is-ready` does
  useEffect(() => {
    if (loading) return;
    const root = document.documentElement;
    root.classList.add("is-ready");
    return () => root.classList.remove("is-ready");
  }, [loading]);

  return (
    <ReadyContext.Provider value={ready}>
      {loading && <PageLoader onDone={done} />}
      <div className="space-y-5">
        {/* ROW 1: overview / warehouse / operations */}
        <div className="grid gap-5 lg:grid-cols-2 2xl:grid-cols-12">
          {/* CENTER: welcome, live storefront scene, KPI tiles (first in the DOM so it leads on mobile) */}
          <div className="flex flex-col gap-5 lg:col-span-2 2xl:order-2 2xl:col-span-6">
            <WelcomeCard />
            <StoreScene />
          </div>
          {/* LEFT: total sales + revenue trend */}
          <div className="flex flex-col gap-5 2xl:order-1 2xl:col-span-3">
            <TotalSalesCard />
            <RevenuePulseCard />
          </div>
          {/* RIGHT: fulfilment, shipments */}
          <div className="flex flex-col gap-5 2xl:order-3 2xl:col-span-3">
            <FulfilmentCard />
            <LiveShipmentsCard />
          </div>
        </div>

        {/* ROW 2: top buying regions (world map) */}
        <WorldMap />

        {/* ROW 3: top products */}
        <div className="grid gap-5"><TopProducts /></div>

        {/* ROW 5: funnel, segments, campaigns, top customers */}
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-4">
          <FunnelCard />
          <SegmentsCard />
          <CampaignsCard />
          <TopCustomersCard />
        </div>

        {/* ROW 9: stock movement, expiring, abandoned carts */}
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          <StockMovementCard />
          <ExpiringCard />
          <AbandonedCartsCard />
        </div>

        {/* QUICK ACTIONS */}
        <section className="oc flex flex-col gap-3 p-3 lg:flex-row lg:items-center" aria-labelledby="quick-title">
          <h2 id="quick-title" className="shrink-0 px-2 text-xs font-bold uppercase tracking-wider text-muted">Quick Actions</h2>
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
            <Link to={all_routes.addProduct} className="quick-action tone-sage"><i className="ti ti-plus" />Add product</Link>
            <Link to={all_routes.discounts} className="quick-action tone-gold"><i className="ti ti-discount" />Create discount</Link>
            <Link to={all_routes.orders} className="quick-action tone-sky"><i className="ti ti-package" />Manage orders</Link>
            <Link to={all_routes.salesReports} className="quick-action tone-sage"><i className="ti ti-chart-line" />View reports</Link>
          </div>
        </section>
      </div>
    </ReadyContext.Provider>
  );
}
