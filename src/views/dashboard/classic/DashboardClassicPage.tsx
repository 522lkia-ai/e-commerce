import { useCallback, useEffect, useRef, useState } from "react";
import { notify } from "@/core/ui/feedback";
import Analytics from "./Analytics";
import Hero from "./Hero";
import KpiBento from "./KpiBento";
import { LiveActivity, LiveCheckout, PosTerminalWidget } from "./LiveSections";
import ProductShowcase from "./ProductShowcase";
import RecentOrders from "./RecentOrders";

/** The classic page is styled through `html[data-skin="classic"]` and `body[data-page="dashboard-classic"]`; set while mounted. */
function usePageSkin() {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevSkin = html.dataset.skin;
    const prevPage = body.dataset.page;
    html.dataset.skin = "classic";
    body.dataset.page = "dashboard-classic";
    return () => {
      if (prevSkin === undefined) delete html.dataset.skin;
      else html.dataset.skin = prevSkin;
      if (prevPage === undefined) delete body.dataset.page;
      else body.dataset.page = prevPage;
    };
  }, []);
}

/** Skeleton overlays: shown on first paint and on Refresh for 900 ms. */
function useSkeleton() {
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const pending = timers.current;
    pending.push(setTimeout(() => setLoading(false), 900));
    return () => pending.forEach(clearTimeout);
  }, []);
  const refresh = useCallback(() => {
    setLoading(true);
    setSpinning(true);
    timers.current.push(setTimeout(() => setLoading(false), 900), setTimeout(() => setSpinning(false), 900));
    notify.info("Dashboard refreshed", undefined, { icon: "ti-circle-check" });
  }, []);
  return { loading, spinning, refresh };
}

export default function DashboardClassicPage() {
  usePageSkin();
  const { loading, spinning, refresh } = useSkeleton();
  return (
    <div className="space-y-8">
      <Hero />
      <LiveCheckout />
      <KpiBento loading={loading} />
      <Analytics loading={loading} spinning={spinning} onRefresh={refresh} />
      <ProductShowcase />
      <div className="grid gap-5 xl:grid-cols-12">
        <PosTerminalWidget />
        <LiveActivity />
      </div>
      <RecentOrders />
    </div>
  );
}
