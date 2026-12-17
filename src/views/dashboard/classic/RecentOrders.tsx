import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { notify } from "@/core/ui/feedback";
import { image_path } from "@/environment";
import { all_routes } from "@/routes/all_routes";
import { RECENT_ORDERS, type RecentOrder } from "./data";
import { Bar } from "./motion";

const exportOrders = () => notify.success("Recent orders exported as CSV");

/** Order preview drawer: the template's own `.drawer-root` / `.drawer-panel` markup (script.js initDrawer), portalled to body
 *  as in the original (it sits outside <main>). Esc, the backdrop, the close button and "Mark shipped" close it; focus returns to the eye button. */
function OrderDrawer({ order, open, onHide }: { order: RecentOrder; open: boolean; onHide: () => void }) {
  const panelRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => panelRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onHide(); };
    document.addEventListener("keydown", onKey);
    return () => { window.clearTimeout(t); document.removeEventListener("keydown", onKey); };
  }, [open, onHide]);
  const shipped = () => {
    notify.success("Order marked as shipped");
    onHide();
  };
  return createPortal(
    <div className={`drawer-root${open ? " is-open" : ""}`} aria-hidden={!open}>
      <div className="drawer-backdrop" onClick={onHide} />
      <aside ref={panelRef} className="drawer-panel text-ink" role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabIndex={-1}>
        <header className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted">Order preview</p>
            <h2 id="drawer-title" className="text-lg font-bold">{order.id}</h2>
          </div>
          <button type="button" className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink" onClick={onHide} aria-label="Close preview"><i className="ti ti-x text-lg" /></button>
        </header>
        <div className="space-y-5 p-5">
          <div className="flex items-center justify-between">
            <span className={`badge badge-${order.tone}`}>{order.status}</span>
            <span className="text-sm font-bold tabular-nums">{order.amount}</span>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-xs text-muted">Customer</dt><dd className="mt-0.5 font-medium">{order.customer}</dd></div>
            <div><dt className="text-xs text-muted">Payment</dt><dd className="mt-0.5 font-medium">{order.payment}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-muted">Placed</dt><dd className="mt-0.5 font-medium">{order.date}</dd></div>
            <div className="col-span-2"><dt className="text-xs text-muted">Items</dt><dd className="mt-0.5 font-medium">{order.items}</dd></div>
          </dl>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Timeline</p>
            <ol className="mt-3 space-y-3 text-sm">
              <li className="flex gap-3"><span className="mt-1 size-2.5 shrink-0 rounded-full bg-emerald-500" /><span>Order placed</span></li>
              <li className="flex gap-3"><span className="mt-1 size-2.5 shrink-0 rounded-full bg-emerald-500" /><span>Payment captured</span></li>
              <li className="flex gap-3"><span className="mt-1 size-2.5 shrink-0 rounded-full bg-indigo-500" /><span>Packed and dispatched</span></li>
            </ol>
          </div>
        </div>
        <footer className="sticky bottom-0 flex gap-3 border-t border-line bg-surface p-5">
          <Link to={all_routes.invoices} className="btn-ghost flex-1 !py-2.5 text-xs"><i className="ti ti-file-invoice" />Invoice</Link>
          <button type="button" className="btn-primary flex-1 !py-2.5 text-xs" onClick={shipped}><i className="ti ti-truck-delivery" />Mark shipped</button>
        </footer>
      </aside>
    </div>,
    document.body,
  );
}

const LOW_STOCK = [
  ["USB-C Fast Charger 65W", "2 left", "text-danger", 8, "bg-rose-500"],
  ["Smart Watch Strap", "4 left", "text-danger", 16, "bg-rose-500"],
  ["Yoga Mat Premium", "8 left", "text-warning", 32, "bg-amber-500"],
] as const;

const TOP_CUSTOMERS = [
  ["avatar-05.jpg", "Vikram Singh", "18 orders · Gold", "₹92,400"],
  ["avatar-02.jpg", "Meera Iyer", "14 orders · Gold", "₹78,150"],
  ["avatar-04.jpg", "Ananya Rao", "11 orders · Silver", "₹61,020"],
] as const;

export default function RecentOrders() {
  const [order, setOrder] = useState<RecentOrder>(RECENT_ORDERS[0]);
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const hide = useCallback(() => { setOpen(false); opener.current?.focus(); }, []);
  return (
    <>
      <div className="grid gap-5 xl:grid-cols-12">
        <Card className="overflow-hidden xl:col-span-8" aria-labelledby="recent-title">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 id="recent-title" className="card-title text-lg">Recent Orders</h2>
              <p className="text-xs text-muted">Click a row's menu to preview an order</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" icon="ti-download" className="!px-3 !py-2 text-xs" onClick={exportOrders}>Export</Button>
              <Link to={all_routes.orders} className="btn-primary !px-3 !py-2 text-xs">All orders<i className="ti ti-arrow-right" /></Link>
            </div>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[40rem]">
              <thead>
                <tr className="border-b border-line"><th className="th">Order</th><th className="th">Customer</th><th className="th">Product</th><th className="th text-right">Total</th><th className="th">Status</th><th className="th"><span className="sr-only">Preview</span></th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {RECENT_ORDERS.map((o) => (
                  <tr key={o.id} className="transition hover:bg-surface-2/60">
                    <td className="td font-semibold text-ink">{o.id}</td>
                    <td className="td"><span className="flex items-center gap-2.5"><img src={`${image_path}/avatar/${o.avatar}`} alt="" className="size-8 rounded-full object-cover" /><span className="font-medium text-ink">{o.customer}</span></span></td>
                    <td className="td"><span className="flex items-center gap-2.5"><img src={`${image_path}/products/${o.productImage}`} alt="" className="size-9 shrink-0 rounded-lg border border-line object-cover" loading="lazy" /><span className="text-muted">{o.product}</span></span></td>
                    <td className="td text-right font-semibold tabular-nums text-ink">{o.amount}</td>
                    <td className="td"><Badge tone={o.tone}>{o.status}</Badge></td>
                    <td className="td text-right"><button type="button" onClick={(e) => { opener.current = e.currentTarget; setOrder(o); setOpen(true); }} className="grid size-8 place-items-center rounded-lg border border-line text-muted transition hover:bg-surface-2 hover:text-ink" aria-label={`Preview order ${o.id}`}><i className="ti ti-eye" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="grid gap-5 xl:col-span-4">
          <Card className="p-5" aria-labelledby="low-title">
            <div className="flex items-center justify-between">
              <h2 id="low-title" className="card-title text-lg">Low Stock Alerts</h2>
              <span className="badge badge-danger !px-2 !py-0.5 !text-[10px] normal-case tracking-normal">24 items</span>
            </div>
            <ul className="mt-4 space-y-4">
              {LOW_STOCK.map(([name, left, tone, pct, color]) => (
                <li key={name}>
                  <div className="flex justify-between text-xs"><span className="font-medium text-ink">{name}</span><span className={`font-semibold tabular-nums ${tone}`}>{left}</span></div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><Bar pct={pct} className={`block h-full rounded-full ${color}`} /></div>
                </li>
              ))}
            </ul>
            <Link to={all_routes.inventory} className="btn-ghost mt-5 w-full !py-2.5 text-xs">Manage inventory<i className="ti ti-arrow-right" /></Link>
          </Card>

          <Card className="p-5" aria-labelledby="top-customers-title">
            <div className="flex items-center justify-between">
              <h2 id="top-customers-title" className="card-title text-lg">Top Customers</h2>
              <Link to={all_routes.customers} className="text-xs font-semibold text-primary dark:text-primary-light">View all</Link>
            </div>
            <ul className="mt-4 space-y-3">
              {TOP_CUSTOMERS.map(([avatar, name, meta, total]) => (
                <li key={name} className="flex items-center gap-3"><img src={`${image_path}/avatar/${avatar}`} alt="" className="size-10 rounded-full object-cover" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{name}</p><p className="text-xs text-muted">{meta}</p></div><span className="text-sm font-semibold tabular-nums text-ink">{total}</span></li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      <OrderDrawer order={order} open={open} onHide={hide} />
    </>
  );
}
