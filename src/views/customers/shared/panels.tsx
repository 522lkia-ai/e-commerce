"use no memo";
/** Building blocks of the Customer Details page: cards, feed, order table, copy button and the small tab panels. */
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Empty from "@/components/ui/Empty";
import Stars from "@/components/ui/Stars";
import Thumb from "@/components/ui/Thumb";
import Chip2 from "@/components/ui/Chip";
import { Chip, DateCell, ItemThumbs, Metric, OrderChip, OrderLink, PayChip, PayMethod } from "@/components/shop";
import { all_routes } from "@/routes/all_routes";
import { notify } from "@/core/ui/feedback";
import { addressLine, type Customer, type Feedback } from "@/core/data/shop";
import { ago, fmtDate, fmtDateTime, money } from "@/utils/format";
import { FEED_ICONS, type FeedEvent, type Insights } from "./insights";

export const link = "text-xs font-semibold text-primary hover:underline";
export const flush = "!p-0 overflow-hidden [&>div:first-child]:px-5 [&>div:first-child]:pt-5";

/** `.oc` panel with an icon title and an optional right-hand aside. */
export function Card({ icon, title, children, aside, cls = "" }: { icon: string; title: string; children: ReactNode; aside?: ReactNode; cls?: string }) {
  return (
    <section className={`oc p-5 ${cls}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="panel-title"><i className={`ti ${icon}`} />{title}</h3>{aside}</div>
      {children}
    </section>
  );
}

export function CopyBtn({ text }: { text: string }) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); notify.info("Copied to clipboard"); } catch { notify.warn("Could not copy"); }
  };
  return <button type="button" className="cd-copy" aria-label={`Copy ${text}`} title="Copy" onClick={() => void copy()}><i className="ti ti-copy" /></button>;
}

export function FeedCard({ f }: { f: Feedback }) {
  return (
    <article className="rev-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2"><Stars rating={f.rating} /><span className="tag">{f.kind}</span><Chip kind="state" status={f.status} /></div>
          <p className="mt-2 text-[13px] font-bold text-ink">{f.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{f.body}</p>
        </div>
        <span className="shrink-0 text-[11px] text-muted">{ago(f.date)}</span>
      </div>
      {f.reply && <div className="mt-3 rounded-xl bg-surface-2 p-3 text-xs text-muted"><b className="text-ink">Store reply</b><br />{f.reply.text}</div>}
    </article>
  );
}

export function FeedItem({ e, last }: { e: FeedEvent; last: boolean }) {
  return (
    <li className={last ? "is-last" : ""}>
      <span className="tl-dot"><i className={`ti ${FEED_ICONS[e.type]}`} /></span>
      <div className="min-w-0">
        <p className="text-xs font-bold text-ink">{e.href ? <Link to={e.href} className="hover:text-primary">{e.label}</Link> : e.label}</p>
        <p className="truncate text-[11px] text-muted">{e.note}</p>
        <p className="text-[10.5px] text-muted/80">{fmtDateTime(e.at)} · {ago(e.at)}</p>
      </div>
    </li>
  );
}
export const Feed = ({ events }: { events: FeedEvent[] }) => <ol className="tl is-feed">{events.map((e, i, a) => <FeedItem key={i} e={e} last={i === a.length - 1} />)}</ol>;

export function OrderTable({ list }: { list: Insights["orders"] }) {
  if (!list.length) return <Empty icon="ti-shopping-cart-off" title="No orders yet" text="Orders placed by this customer will appear here." />;
  return (
    <div className="overflow-x-auto">
      <table className="tbl" style={{ minWidth: "42rem" }}>
        <thead><tr><th className="pl-5">Order</th><th>Date</th><th>Items</th><th className="num">Total</th><th>Payment</th><th className="pr-5">Status</th></tr></thead>
        <tbody>
          {list.map((o) => (
            <tr key={o.id}>
              <td className="pl-5"><OrderLink id={o.id} /></td><td><DateCell iso={o.createdAt} /></td><td><ItemThumbs items={o.items} /></td>
              <td className="num"><b>{money(o.total)}</b></td><td><PayChip o={o} /></td><td className="pr-5"><OrderChip o={o} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- other tabs ---------------- */
export function PaymentsPanel({ x }: { x: Insights }) {
  const paid = x.txns.filter((t) => t.status === "success" || t.status === "refunded").reduce((s, t) => s + t.amount, 0), ref = x.refunds.filter((r) => r.status === "processed").reduce((s, r) => s + r.amount, 0);
  const due = x.invoices.filter((i) => ["unpaid", "overdue"].includes(i.status)).reduce((s, i) => s + i.amount, 0);
  const side = [
    x.invoices.length ? (
      <Card key="inv" icon="ti-file-invoice" title="Invoices">
        <ul className="space-y-2">
          {x.invoices.map((i) => (
            <li key={i.id} className="li-row">
              <span className="oc-ico tone-gold"><i className="ti ti-file-invoice" /></span>
              <div className="min-w-0 flex-1"><Link to={`${all_routes.invoices}?q=${i.id}`} className="block truncate text-xs font-bold text-ink hover:text-primary">{i.id}</Link><p className="text-[11px] text-muted"><OrderLink id={i.orderId} /> · {i.terms} · issued {fmtDate(i.issuedAt)}</p></div>
              <b className="text-xs tabular-nums">{money(i.amount)}</b><Chip kind="invoice" status={i.status} />
            </li>
          ))}
        </ul>
      </Card>
    ) : null,
    x.refunds.length ? (
      <Card key="rf" icon="ti-receipt-refund" title="Refunds">
        <ul className="space-y-2">
          {x.refunds.map((r) => (
            <li key={r.id} className="li-row">
              <span className="oc-ico tone-clay"><i className="ti ti-receipt-refund" /></span>
              <div className="min-w-0 flex-1"><Link to={`${all_routes.refundManagement}?q=${r.id}`} className="block truncate text-xs font-bold text-ink hover:text-primary">{r.id} · {r.reason}</Link><p className="text-[11px] text-muted"><OrderLink id={r.orderId} /> · {fmtDate(r.requestedAt)}</p></div>
              <b className="text-xs tabular-nums">{money(r.amount)}</b><Chip kind="refund" status={r.status} />
            </li>
          ))}
        </ul>
      </Card>
    ) : null,
  ].filter(Boolean);
  return (
    <div className="space-y-5">
      <dl className="grid gap-3 sm:grid-cols-3"><Metric label="Total paid" value={money(paid)} tone="sage" icon="ti-circle-check" /><Metric label="Refunded" value={money(ref)} tone="clay" icon="ti-receipt-refund" /><Metric label="Outstanding" value={money(due)} tone={due ? "gold" : "sky"} icon="ti-file-invoice" /></dl>
      {x.txns.length ? (
        <Card icon="ti-arrows-exchange" title="Transactions" cls={flush}>
          <div className="overflow-x-auto">
            <table className="tbl" style={{ minWidth: "40rem" }}>
              <thead><tr><th className="pl-5">Transaction</th><th>Order</th><th>Method</th><th className="num">Amount</th><th>Status</th><th className="pr-5">Date</th></tr></thead>
              <tbody>
                {x.txns.map((t) => (
                  <tr key={t.id}><td className="pl-5 font-mono text-xs">{t.id}</td><td><OrderLink id={t.orderId} /></td><td><PayMethod method={t.method} /></td><td className="num"><b>{money(t.amount)}</b></td><td><Chip kind="txn" status={t.status} /></td><td className="pr-5"><DateCell iso={t.at} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
      {side.length > 0 && <div className={`grid gap-5 ${side.length > 1 ? "lg:grid-cols-2" : ""}`}>{side}</div>}
    </div>
  );
}

export function AddressesPanel({ c, onAdd, onDefault, onRemove }: { c: Customer; onAdd: () => void; onDefault: (id: string) => void; onRemove: (id: string) => void }) {
  return (
    <Card icon="ti-map-pin" title="Saved addresses" aside={<button type="button" className="btn-soft" onClick={onAdd}><i className="ti ti-plus" />Add address</button>}>
      <div className="grid gap-3 sm:grid-cols-2">
        {c.addresses.map((a) => (
          <div key={a.id} className="addr">
            <b>{a.label}{a.isDefault && <> <span className="chip chip-up ml-1">Default</span></>}</b>{addressLine(a)}
            <div className="mt-3 flex gap-2">
              {!a.isDefault && <button type="button" className="btn-soft !px-2 !py-1 text-[11px]" onClick={() => onDefault(a.id)}>Make default</button>}
              <button type="button" className="btn-soft !px-2 !py-1 text-[11px]" onClick={() => onRemove(a.id)}><i className="ti ti-trash" />Remove</button>
            </div>
          </div>
        ))}
        {!c.addresses.length && <p className="text-xs text-muted">No addresses saved.</p>}
      </div>
    </Card>
  );
}

export function WishlistPanel({ x }: { x: Insights }) {
  const val = x.wish.reduce((s, p) => s + p.price, 0);
  return (
    <Card icon="ti-heart" title="Wishlist" aside={x.wish.length ? <span className="text-[11px] text-muted">{x.wish.length} items · <b className="text-ink">{money(val)}</b></span> : undefined}>
      {x.wish.length ? (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {x.wish.map((p) => (
            <div key={p.id} className="li-row"><Thumb image={p.image} icon={p.icon} tone={p.tone} /><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{p.name}</p><p className="text-[11px] text-muted">{money(p.price)}</p></div><Chip2 status={p.state} /></div>
          ))}
        </div>
      ) : <Empty icon="ti-heart-off" title="Nothing saved" text="This customer has an empty wishlist." />}
    </Card>
  );
}

export function NotesPanel({ c, onAdd, onDelete }: { c: Customer; onAdd: () => void; onDelete: (i: number) => void }) {
  return (
    <Card icon="ti-notes" title="Internal notes" aside={<button type="button" className="btn-soft" onClick={onAdd}><i className="ti ti-plus" />Add note</button>}>
      {c.notes.length ? (
        <ul className="space-y-2.5">
          {c.notes.map((n, i) => (
            <li key={i} className="li-row items-start">
              <span className="oc-ico tone-gold"><i className="ti ti-quote" /></span>
              <div className="min-w-0 flex-1"><p className="text-xs text-ink">{n.text}</p><p className="mt-1 text-[11px] text-muted">{n.by} · {ago(n.at)}</p></div>
              <button type="button" className="ibtn is-danger" aria-label="Delete note" onClick={() => onDelete(i)}><i className="ti ti-trash" /></button>
            </li>
          ))}
        </ul>
      ) : <Empty icon="ti-notes-off" title="No notes" text="Only your team can see notes." />}
    </Card>
  );
}
