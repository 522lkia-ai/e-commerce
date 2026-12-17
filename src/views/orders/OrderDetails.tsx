"use no memo";
import { useReducer, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ModuleHero from "@/components/module/ModuleHero";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import Thumb from "@/components/ui/Thumb";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { all_routes } from "@/routes/all_routes";
import { Avatar, Chip, CustLink, DefList, Metric, OrderChip, PartnerTag, PayChip, PayMethod, ORDER_ICONS, TRACK_ICONS, Timeline, methodName, useFormDialog } from "@/components/shop";
import { db as cdb } from "@/core/data/catalog";
import { CHANNELS, PAY, addressLine, commit, customer, customerStats, db, order as getOrder, outletName, partner, shipMethod, type Order } from "@/core/data/shop";
import { useShop } from "@/hooks/useShop";
import { notify } from "@/core/ui/feedback";
import { ago, fmtDate, fmtDateTime, money, moneyShort } from "@/utils/format";
import { STAGE, actionsFor, byId, label, saveNote, sumQty, type FlowApi } from "./shared/workflow";
import FldSelect from "@/components/prime/FldSelect";

type Tone = "success" | "danger" | "warning" | "info";
const toast = (msg: string, tone: Tone = "success") => {
  if (tone === "danger") notify.error(msg); else if (tone === "warning") notify.warn(msg); else if (tone === "info") notify.info(msg); else notify.success(msg);
};

/* ---- small helpers for the richer layout ---- */
const when = (iso: string) => (iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
const evAt = (o: Order, s: string) => o.timeline.find((e) => e.status === s)?.at || "";
const dur = (ms: number) => { const m = Math.max(1, Math.round(ms / 6e4)); if (m < 90) return m + " min"; const h = Math.round(m / 60); return h < 48 ? h + " h" : Math.round(h / 24) + " d"; };
const unitCost = (l: Order["items"][number]) => { const p = cdb.products.find((x) => x.id === l.productId); return p ? p.cost : Math.round(l.price * 0.6); };
const ordered = () => [...db.orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

function CopyBtn({ text, label: l = "Copy" }: { text: string; label?: string }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); toast("Copied to clipboard", "info"); } catch { toast("Could not copy. Select the text instead.", "warning"); }
  };
  return <button type="button" className="ibtn !size-7 no-print" aria-label={l} title={l} onClick={() => void copy()}><i className="ti ti-copy" /></button>;
}

function Stepper({ o }: { o: Order }) {
  const reached = o.timeline.map((e) => e.status);
  let steps: [string, string, string][] = [["new", "Placed", "ti-shopping-cart-plus"], ["processing", "Preparing", "ti-box"], ["shipped", "Shipped", "ti-truck-delivery"], ["delivered", "Delivered", "ti-circle-check"]];
  const bad = o.status === "cancelled" || o.status === "returned";
  if (o.status === "cancelled") steps = [steps[0], ["cancelled", "Cancelled", "ti-circle-x"]];
  else if (o.status === "returned") steps = [...steps, ["returned", "Returned", "ti-arrow-back-up"]];
  const lastIdx = steps.reduce((m, s, i) => (reached.includes(s[0]) || s[0] === "new" ? i : m), 0);
  const at = (s: string) => (s === "new" ? o.createdAt : s === "delivered" ? o.deliveredAt || evAt(o, "delivered") : evAt(o, s));
  return (
    <ol className="steps" aria-label="Order progress">
      {steps.map((s, i) => {
        const done = i <= lastIdx, now = i === lastIdx, isBad = bad && i === steps.length - 1;
        return (
          <li key={s[0]} className={`step ${done ? "is-done" : ""} ${now ? "is-now" : ""} ${isBad ? "is-bad" : ""}`} aria-current={now ? "step" : undefined}>
            <span><i className={`ti ${s[2]}`} /></span>{s[1]}
            <small className="od-step-time">{done && at(s[0]) ? when(at(s[0])) : "Waiting"}</small>
          </li>
        );
      })}
    </ol>
  );
}

const Sum = ({ k, v, total }: { k: ReactNode; v: ReactNode; total?: boolean }) => <div className={`sumrow ${total ? "is-total" : ""}`}><span>{k}</span><b>{v}</b></div>;

function InternalNote({ o, onSave }: { o: Order; onSave: (v: string) => void }) {
  const [text, setText] = useState(o.notes || "");
  return (
    <section className="oc rise rise-1 p-5 no-print"><h3 className="panel-title mb-3"><i className="ti ti-notes" />Internal note</h3>
      <textarea id="od-note" className="fld" rows={3} maxLength={300} placeholder="Visible to your team only" aria-label="Internal note" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="mt-2 flex items-center justify-between"><span className="text-[11px] text-muted"><span id="od-note-n">{text.length}</span> / 300</span><button type="button" className="btn-soft" id="od-save-note" onClick={() => onSave(text.trim())}><i className="ti ti-device-floppy" />Save note</button></div>
    </section>
  );
}

export default function OrderDetails() {
  useShop();
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const [ask, formNode] = useFormDialog();
  const [sp, setSp] = useSearchParams();
  const o = getOrder(sp.get("id") || "") || ordered()[0];

  const api: FlowApi = { done: (msg, tone = "success") => { commit(); if (msg) toast(msg, tone); bump(); }, toast, confirm: confirmBox, form: ask, refresh: bump };
  const pick = (id: string) => { setSp({ id }, { replace: true }); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const hero = <ModuleHero group="orders" current="orderDetails" title="Order Details" icon="ti-receipt" groupTo="orders" description="Everything about a single order: items, customer, delivery, payment, invoice and a full history. Pick an order below or open one from any list." />;

  if (!o) {
    return (
      <>
        {hero}
        <div id="od" className="space-y-5"><Empty icon="ti-shopping-cart-off" title="No orders yet" text="Create an order from the All Orders page." /></div>
      </>
    );
  }

  const c = customer(o.customerId), a = o.ship.address, st = c ? customerStats(c.id) : null, sm = shipMethod(o.ship.method);
  const acts = actionsFor(o);
  const main = acts.filter((x) => x.primary), rest = acts.filter((x) => !x.primary && !x.href && x.id !== "cancel"), links = acts.filter((x) => x.href), cancel = acts.find((x) => x.id === "cancel");
  const inv = db.invoices.find((i) => i.orderId === o.id), rf = db.refunds.find((r) => r.orderId === o.id), tx = db.txns.find((t) => t.id === o.payment.txnId);

  // numbers
  const wt = Math.round(o.weight * 10) / 10, units = sumQty(o), cost = o.items.reduce((s, l) => s + unitCost(l) * l.qty, 0), net = o.total - o.tax, gross = net - cost, margin = net ? gross / net * 100 : 0;
  const live = !["delivered", "cancelled", "returned"].includes(o.status);
  const eta = o.deliveredAt || (live && o.ship.method !== "pickup" ? new Date(new Date(o.createdAt).getTime() + (sm?.etaMax || 4) * 864e5).toISOString() : "");
  const others = c ? db.orders.filter((x) => x.customerId === c.id && x.id !== o.id).sort((p, q) => new Date(q.createdAt).getTime() - new Date(p.createdAt).getTime()).slice(0, 3) : [];
  const paidAt = evAt(o, "payment"), procAt = evAt(o, "processing"), shipAt = evAt(o, "shipped"), delAt = o.deliveredAt || evAt(o, "delivered");
  const t0 = new Date(o.createdAt).getTime();
  const sla = ([[paidAt, "Payment", "ti-credit-card"], [procAt, "Accepted", "ti-check"], [shipAt, "Shipped", "ti-truck-delivery"], [delAt, "Delivered", "ti-circle-check"]] as [string, string, string][]).filter((x) => x[0]);
  const comms: [string, string, string, string][] = [["ti-mail", "Order confirmation", "Email", o.createdAt]];
  if (["paid", "refunded"].includes(o.payment.status)) comms.push(["ti-receipt", "Payment receipt", "Email", paidAt || o.createdAt]);
  if (shipAt) comms.push(["ti-truck-delivery", "Shipped, tracking link", "SMS and email", shipAt]);
  if (delAt) comms.push(["ti-circle-check", "Delivery confirmation", "SMS", delAt]);
  if (o.status === "cancelled") comms.push(["ti-circle-x", "Cancellation notice", "Email", evAt(o, "cancelled") || o.updatedAt]);
  if (o.payment.status === "refunded") comms.push(["ti-receipt-refund", "Refund processed", "Email", rf?.processedAt || o.updatedAt]);

  const payLabel = PAY[o.payment.method]?.label || o.payment.method;
  const kpis: Kpi[] = [
    { label: "Order total", text: money(o.total), icon: "ti-receipt", tone: "gold", delta: o.discount ? `${money(o.discount)} off` : "No discount", deltaTone: o.discount ? "chip-up" : "chip-muted", note: `Includes ${money(o.tax)} GST` },
    { label: "Items", value: units, icon: "ti-shopping-bag", tone: "sky", delta: `${o.items.length} product${o.items.length === 1 ? "" : "s"}`, deltaTone: "chip-sky", note: `${wt} kg to ship` },
    { label: "Payment", text: payLabel, icon: "ti-credit-card", tone: o.payment.status === "paid" ? "sage" : o.payment.status === "failed" ? "clay" : "plum", delta: label(o.payment.status), deltaTone: o.payment.status === "paid" ? "chip-up" : o.payment.status === "failed" ? "chip-down" : "chip-gold", note: tx ? `Txn ${tx.id}` : "No transaction yet" },
    { label: o.deliveredAt ? "Delivered" : "Delivery", text: eta ? fmtDate(eta) : o.status === "cancelled" ? "Cancelled" : o.ship.method === "pickup" ? "Pickup" : "Pending", icon: "ti-truck-delivery", tone: "clay", delta: methodName(o.ship.method), deltaTone: "chip-sky", note: o.ship.partnerId ? "via " + (partner(o.ship.partnerId)?.name || "courier") : "Courier not assigned yet" },
  ];

  const docs: [string, string, { id: string } | undefined, string, ReactNode, string][] = [
    ["ti-arrows-exchange", "Transaction", tx, tx ? `${all_routes.transactions}?q=${tx.id}` : "", tx && <Chip kind="txn" status={tx.status} />, "sky"],
    ["ti-file-invoice", "Invoice", inv, inv ? `${all_routes.invoices}?q=${inv.id}` : "", inv && <Chip kind="invoice" status={inv.status} />, "gold"],
    ["ti-receipt-refund", "Refund", rf, rf ? `${all_routes.refundManagement}?q=${rf.id}` : "", rf && <Chip kind="refund" status={rf.status} />, "clay"],
  ];
  const runAct = (id: string) => { const act = byId(id); if (act) void act.run(o, api); };

  return (
    <>
      {hero}
      <section className="oc rise rise-1 p-4 sm:p-5 no-print" aria-label="Choose an order">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="od-pick" className="fld-label !mb-0">Order</label>
          <FldSelect id="od-pick" className="fld fld-sm !w-auto min-w-[16rem] max-w-full" value={o.id} onChange={(e) => pick(e.target.value)}>
            {ordered().map((x) => <option key={x.id} value={x.id}>#{x.id} · {customer(x.customerId)?.name || "Guest"} · {label(x.status)}</option>)}
          </FldSelect>
          <Link to={all_routes.orders} className="btn-soft ml-auto"><i className="ti ti-arrow-left" />All orders</Link>
        </div>
      </section>
      <div id="od" className="space-y-5">
        <section className="oc welcome rise overflow-hidden p-5 sm:p-6">
          <span className="welcome-orb" aria-hidden="true" />
          <div className="relative flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0"><p className="oc-eyebrow">Order</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-2"><h2 className="text-2xl font-extrabold tracking-tight text-ink">#{o.id}</h2><CopyBtn text={o.id} label="Copy order number" /><OrderChip o={o} /><PayChip o={o} />{o.coupon ? <span className="code-pill">{o.coupon}</span> : null}</div>
              <p className="mt-1.5 text-xs text-muted">Placed {fmtDateTime(o.createdAt)} ({ago(o.createdAt)}) via {CHANNELS[o.channel][0]}{o.outlet && o.channel === "pos" ? " · " + outletName(o.outlet) : ""}</p></div>
            <div className="no-print flex flex-wrap items-center gap-2">
              {links.map((x) => <Link key={x.id} to={x.href!(o)} className="btn-soft"><i className={`ti ${x.icon}`} />{x.label}</Link>)}
              <button type="button" className="btn-soft" id="od-print" onClick={() => window.print()}><i className="ti ti-printer" />Print</button>
              {rest.map((x) => <button key={x.id} type="button" className="btn-soft" onClick={() => runAct(x.id)}><i className={`ti ${x.icon}`} />{x.label}</button>)}
              {cancel && <button type="button" className="btn-soft !text-danger" onClick={() => runAct("cancel")}><i className="ti ti-circle-x" />Cancel</button>}
              {main.map((x) => <button key={x.id} type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={() => runAct(x.id)}><i className={`ti ${x.icon}`} />{x.label}</button>)}
            </div>
          </div>
          <div className="relative mt-7 px-1 sm:px-6"><Stepper o={o} /></div>
          {o.status === "shipped" && o.shipState === "delayed" && <p className="relative mt-5 flex items-center gap-2 rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger"><i className="ti ti-alert-triangle" />The courier reported a delay on this shipment. Check the tracking history below.</p>}
          {o.status === "processing" && o.stage && STAGE[o.stage] && <p className="relative mt-5 flex items-center gap-2 rounded-xl bg-surface-2 p-3 text-xs text-muted"><i className="ti ti-info-circle text-primary" />Packing stage: <b className="text-ink">{STAGE[o.stage][0]}</b></p>}
          {o.notes ? <p className="relative mt-5 flex items-start gap-2 rounded-xl border border-amber-300/50 bg-amber-100/40 p-3 text-xs text-ink"><i className="ti ti-pin mt-0.5 text-amber-600" /><span><b>Note from the team:</b> {o.notes}</span></p> : null}
        </section>

        <KpiCards items={kpis} />

        <div className="grid gap-5 xl:grid-cols-3">
          <div className="min-w-0 space-y-5 xl:col-span-2">
            <section className="oc rise rise-1 overflow-hidden"><div className="flex items-center justify-between gap-2 p-5 pb-3"><h3 className="panel-title"><i className="ti ti-shopping-bag" />Items <span className="chip chip-muted">{units}</span></h3><span className="text-[11px] text-muted">{o.items.length} product{o.items.length === 1 ? "" : "s"} · {wt} kg</span></div>
              <div className="overflow-x-auto"><table className="tbl min-w-[36rem]"><thead><tr><th scope="col" className="pl-5">Product</th><th scope="col" className="num">Price</th><th scope="col" className="num">Qty</th><th scope="col" className="num">Margin</th><th scope="col" className="num pr-5">Total</th></tr></thead><tbody>
                {o.items.map((l, i) => {
                  const mg = l.price ? Math.round((l.price - unitCost(l)) / l.price * 100) : 0;
                  return (
                    <tr key={i}>
                      <td className="pl-5"><div className="flex items-center gap-3"><Thumb image={l.image} icon={l.icon} tone={l.tone} size="3rem" /><div className="min-w-0"><Link to={`${all_routes.productDetails}?id=${encodeURIComponent(l.productId)}`} className="block max-w-[16rem] truncate text-[13px] font-bold text-ink hover:text-primary">{l.name}</Link><p className="text-[11px] text-muted">{l.sku}</p></div></div></td>
                      <td className="num">{money(l.price)}</td><td className="num">{l.qty}</td>
                      <td className="num"><span className={`chip ${mg >= 45 ? "chip-up" : mg >= 30 ? "chip-gold" : "chip-down"}`}>{mg}%</span></td>
                      <td className="num pr-5 font-bold">{money(l.qty * l.price)}</td>
                    </tr>
                  );
                })}</tbody></table></div>
              <div className="grid gap-6 border-t border-line p-5 md:grid-cols-2">
                <div><h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">Order summary</h4><div className="space-y-1.5">
                  <Sum k="Subtotal" v={money(o.subtotal)} />
                  {o.discount ? <div className="sumrow"><span>Discount <span className="code-pill !py-0">{o.coupon}</span></span><b className="text-emerald-700">−{money(o.discount)}</b></div> : null}
                  <Sum k={`Shipping (${methodName(o.ship.method)})`} v={o.shipFee ? money(o.shipFee) : "Free"} />
                  <Sum k="GST included (18%)" v={money(o.tax)} />
                  <Sum k="Total" v={money(o.total)} total />
                </div></div>
                <div><h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-muted">Profit on this order</h4>
                  <div className="space-y-2.5 text-xs">
                    <div><div className="flex justify-between"><span className="text-muted">Net revenue (ex GST)</span><b className="tabular-nums text-ink">{money(net)}</b></div><div className="track mt-1"><span style={{ width: "100%" }} /></div></div>
                    <div><div className="flex justify-between"><span className="text-muted">Product cost</span><b className="tabular-nums text-ink">{money(cost)}</b></div><div className="track mt-1 tone-clay"><span style={{ width: Math.min(100, net ? cost / net * 100 : 0).toFixed(0) + "%" }} /></div></div>
                    <div><div className="flex justify-between"><span className="font-semibold text-ink">Gross profit</span><b className={`tabular-nums ${gross >= 0 ? "text-emerald-700" : "text-orange-700"}`}>{money(gross)} <span className="font-semibold text-muted">· {margin.toFixed(1)}%</span></b></div><div className="track mt-1 tone-sage"><span style={{ width: Math.max(0, Math.min(100, margin)).toFixed(0) + "%" }} /></div></div>
                  </div></div>
              </div>
            </section>
            <section className="oc rise rise-1 p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="panel-title"><i className="ti ti-history" />Order timeline</h3>
              {sla.length > 1 && <div className="flex flex-wrap gap-1.5" aria-label="Fulfilment timings">{sla.slice(1).map((s) => <span key={s[1]} className="chip chip-muted" title="Time from order placed"><i className={`ti ${s[2]}`} />{s[1]} in {dur(new Date(s[0]).getTime() - t0)}</span>)}</div>}</div>
              <Timeline events={o.timeline} icons={ORDER_ICONS} /></section>
            {o.tracking.length > 0 && (
              <section className="oc rise rise-1 p-5"><div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="panel-title"><i className="ti ti-map-pin" />Shipment tracking</h3><div className="flex flex-wrap items-center gap-2">{o.ship.awb && <><span className="chip chip-muted font-mono">{o.ship.awb}</span><CopyBtn text={o.ship.awb} label="Copy AWB" /></>}<Link to={`${all_routes.shipmentTracking}?order=${encodeURIComponent(o.id)}`} className="btn-soft no-print"><i className="ti ti-external-link" />Open tracker</Link></div></div>
                <Timeline events={o.tracking.map((e) => ({ ...e, label: ({ picked: "Picked up", "in-transit": "In transit", "out-for-delivery": "Out for delivery", delivered: "Delivered", exception: "Delivery exception" } as Record<string, string>)[e.status] || e.status }))} icons={TRACK_ICONS} /></section>
            )}
            <section className="oc rise rise-1 p-5 no-print"><h3 className="panel-title mb-3"><i className="ti ti-messages" />Customer messages</h3>
              <ul className="space-y-1.5">{comms.map((m) => (
                <li key={m[1]} className="li-row !py-2 tone-sky"><span className="oc-ico !size-8 !text-sm"><i className={`ti ${m[0]}`} /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{m[1]}</p><p className="text-[11px] text-muted">{m[2]} · {when(m[3])}</p></div>
                  <button type="button" className="ibtn !size-7" aria-label={`Resend ${m[1]}`} title="Resend" onClick={() => toast(`“${m[1]}” resent to ${c ? c.email : "the customer"}`, "info")}><i className="ti ti-send" /></button></li>
              ))}</ul></section>
            <InternalNote key={o.id + ":" + o.notes} o={o} onSave={(v) => { saveNote(o, v); api.done("Note saved"); }} />
          </div>
          <div className="min-w-0 space-y-5">
            <section className="oc rise rise-2 p-5"><h3 className="panel-title mb-3"><i className="ti ti-user" />Customer</h3>
              {c && st ? (
                <>
                  <div className="flex items-center gap-3"><Avatar c={c} size="3.2rem" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold"><CustLink c={c} /></p><p className="truncate text-[11px] text-muted">{c.email}</p><p className="text-[11px] text-muted">{c.phone}</p></div><span className={`chip ${st.orders > 1 ? "chip-up" : "chip-sky"}`}>{st.orders > 1 ? "Returning" : "New"}</span></div>
                  <dl className="mt-4 grid grid-cols-3 gap-2"><Metric label="Orders" value={st.orders} /><Metric label="Spent" value={moneyShort(st.spent)} tone="sage" /><Metric label="Avg." value={moneyShort(st.aov)} tone="sky" /></dl>
                  {others.length > 0 && (
                    <div className="mt-4"><p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-muted">Previous orders</p><ul className="space-y-1.5">{others.map((x) => (
                      <li key={x.id}><Link to={`${all_routes.orderDetails}?id=${encodeURIComponent(x.id)}`} className={`li-row !py-2 tone-${x.status === "delivered" ? "sage" : x.status === "cancelled" || x.status === "returned" ? "clay" : "gold"}`}><div className="min-w-0 flex-1"><p className="text-xs font-bold text-ink">#{x.id}</p><p className="text-[11px] text-muted">{ago(x.createdAt)}</p></div><b className="text-xs tabular-nums">{money(x.total)}</b><OrderChip o={x} /></Link></li>
                    ))}</ul></div>
                  )}
                  <div className="no-print mt-3 flex gap-2"><Link to={`${all_routes.customerDetails}?id=${encodeURIComponent(c.id)}`} className="btn-soft flex-1"><i className="ti ti-user-circle" />Profile</Link><Link to={`${all_routes.orders}?customer=${encodeURIComponent(c.id)}`} className="btn-soft flex-1"><i className="ti ti-shopping-cart" />All orders</Link></div>
                </>
              ) : <p className="text-xs text-muted">Guest checkout.</p>}
            </section>
            <section className="oc rise rise-2 p-5"><div className="mb-3 flex items-center justify-between gap-2"><h3 className="panel-title"><i className="ti ti-truck-delivery" />Delivery</h3>{eta ? <span className={`chip ${o.deliveredAt ? "chip-up" : "chip-sky"}`}><i className="ti ti-calendar-event" />{o.deliveredAt ? "Delivered " + fmtDate(eta) : "ETA " + fmtDate(eta)}</span> : null}</div>
              <div className="addr"><b>{a.name}</b>{a.line}<br />{a.city}, {a.state} {a.pin}<br /><span className="text-ink">{a.phone}</span></div>
              <div className="no-print mt-2 flex gap-2"><a className="btn-soft flex-1" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressLine(a))}`}><i className="ti ti-map-2" />Open in maps</a><CopyBtn text={addressLine(a)} label="Copy address" /></div>
              <div className="mt-3"><DefList rows={[
                ["Method", methodName(o.ship.method)],
                ["Courier", o.ship.partnerId ? <PartnerTag id={o.ship.partnerId} /> : <span className="text-muted">Not assigned</span>],
                !!o.ship.awb && ["AWB", <span className="inline-flex items-center gap-1 font-mono">{o.ship.awb}<CopyBtn text={o.ship.awb} label="Copy AWB" /></span>],
                ["Weight", wt + " kg"],
                !!sm && sm.etaMin != null && o.ship.method !== "pickup" && ["Promised", `${sm.etaMin}–${sm.etaMax} days`],
              ]} /></div>
            </section>
            <section className="oc rise rise-2 p-5"><h3 className="panel-title mb-3"><i className="ti ti-credit-card" />Payment &amp; documents</h3>
              <DefList rows={[["Method", <PayMethod method={o.payment.method} />], ["Status", <PayChip o={o} />], ["Amount", <b>{money(o.total)}</b>]]} />
              <ul className="mt-3 space-y-1.5">
                {docs.map(([ic, name, rec, href, chip, tone]) => rec ? (
                  <li key={name}><Link to={href} className={`li-row !py-2 tone-${tone}`}><span className="oc-ico !size-8 !text-sm"><i className={`ti ${ic}`} /></span><div className="min-w-0 flex-1"><p className="text-[11px] text-muted">{name}</p><p className="font-mono text-xs font-bold text-ink">{rec.id}</p></div>{chip}</Link></li>
                ) : (
                  <li key={name} className="li-row !py-2 opacity-60 tone-muted"><span className="oc-ico !size-8 !text-sm"><i className={`ti ${ic}`} /></span><div className="min-w-0 flex-1"><p className="text-[11px] text-muted">{name}</p><p className="text-xs text-muted">Not created</p></div></li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
      {formNode}
    </>
  );
}
