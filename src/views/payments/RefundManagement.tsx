"use no memo";
import { Chip, CustCell, CustLink, DefList, ListPage, OrderLink, Section, lastDays, type FieldOption, type FormField } from "@/components/shop";
import { addTimeline, customer, db, newRefund, order, type Refund } from "@/core/data/shop";
import { ago, fmtDate, money, moneyShort, pct } from "@/utils/format";
import { REASONS, REFUND_TO, cname, recent, sum, time } from "./shared/helpers";
import { OrderLines, ViewOrderLink } from "./shared/parts";

/** Marks a refund processed and settles the order, transaction and invoice it belongs to. */
function processRefund(r: Refund) {
  const o = order(r.orderId), now = new Date().toISOString();
  r.status = "processed"; r.processedAt = now;
  if (!o) return;
  const full = r.amount >= o.total;
  o.payment.status = full ? "refunded" : "partial";
  const t = db.txns.find((x) => x.id === r.txnId) || db.txns.find((x) => x.orderId === o.id && x.status === "success");
  if (t && full) t.status = "refunded";
  const inv = db.invoices.find((i) => i.orderId === o.id);
  if (inv && full) inv.status = o.status === "returned" ? "credited" : "void";
  addTimeline(o, "payment", "Refund processed", `${money(r.amount)} to ${REFUND_TO[r.method] || r.method}`, now);
}
const openFor = (id: string) => db.refunds.some((r) => r.orderId === id && ["requested", "approved"].includes(r.status));
const dur = (ms: number) => (ms < 36e5 ? "<1h" : ms < 48 * 36e5 ? Math.round(ms / 36e5) + "h" : (ms / 864e5).toFixed(1) + "d");

const newFields = (): FormField[] => [
  { id: "orderId", label: "Order", type: "select", span: 2, required: true, emptyOption: true, options: (): FieldOption[] => [["", "Choose a paid order…"] as const, ...db.orders.filter((o) => o.payment.status === "paid" && !openFor(o.id)).map((o) => [o.id, `#${o.id} · ${cname(o.customerId)} · ${money(o.total)}`] as const)] },
  { id: "amount", label: "Amount (blank = full order)", type: "number", prefix: "₹", min: 1 }, { id: "method", label: "Refund to", type: "select", options: Object.entries(REFUND_TO) },
  { id: "reason", label: "Reason", type: "select", span: 2, options: REASONS, required: true },
];

/** Refund Management (/refund-management): approve, reject and mark refunded; create a refund by hand. */
export default function RefundManagement() {
  return (
    <ListPage<Refund>
      group="payments" current="refundManagement" title="Refund Management" groupTo="transactions" icon="ti-receipt-refund"
      description="Review refund requests from cancellations and returns, approve or reject them and track the money back to the customer."
      pageKey="refunds" noun="refund" addLabel="New refund" searchPlaceholder="Search refund, order, customer or reason…"
      rows={() => db.refunds}
      search={(r) => [r.id, r.orderId, cname(r.customerId), r.reason].join(" ")}
      kpis={(all) => {
        const pend = all.filter((r) => ["requested", "approved"].includes(r.status)), done = all.filter((r) => r.status === "processed");
        const mo = done.filter((r) => recent(r.processedAt)), times = done.map((r) => time(r.processedAt as string) - time(r.requestedAt));
        return [
          { label: "Pending requests", value: pend.length, icon: "ti-clock", tone: "gold", delta: money(sum(pend, (r) => r.amount)), deltaTone: "chip-gold", trend: [2, 3, 2, 4, 3, 3, pend.length], note: "Awaiting action" },
          { label: "Refunded · 30d", text: moneyShort(sum(mo, (r) => r.amount)), icon: "ti-receipt-refund", tone: "clay", delta: mo.length + " refunds", deltaTone: "chip-sky", trend: lastDays(8, done, (r) => r.processedAt as string, (r) => r.amount), note: "Money returned to customers" },
          { label: "Avg. processing", text: times.length ? dur(sum(times, (x) => x) / times.length) : "—", icon: "ti-hourglass", tone: "sky", note: "Request to refund" },
          { label: "Refund rate", value: pct(all.length, db.orders.length), suffix: "%", icon: "ti-percentage", tone: "plum", delta: `${all.length} of ${db.orders.length} orders`, deltaTone: "chip-muted", trend: [6, 7, 7, 8, 9, 8, 9], note: "Orders that were refunded" },
        ];
      }}
      tabs={[["requested", "Requested", (r) => r.status === "requested"], ["approved", "Approved", (r) => r.status === "approved"], ["processed", "Refunded", (r) => r.status === "processed"], ["rejected", "Rejected", (r) => r.status === "rejected"]]}
      filters={[{ id: "to", label: "Refund method", all: "All methods", options: () => Object.entries(REFUND_TO) as [string, string][], test: (r, v) => r.method === v }]}
      sorts={{
        newest: ["Newest first", (a, b) => time(b.requestedAt) - time(a.requestedAt)],
        "amount-desc": ["Amount: high to low", (a, b) => b.amount - a.amount],
        oldest: ["Oldest first", (a, b) => time(a.requestedAt) - time(b.requestedAt)],
      }}
      columns={[
        { h: "Refund", render: (r, api) => <button type="button" onClick={() => api.openDrawer(r.id)} className="block text-left text-[13px] font-bold text-ink hover:text-primary">{r.id}</button> },
        { h: "Order", render: (r) => <OrderLink id={r.orderId} /> },
        { h: "Customer", render: (r) => <CustCell c={customer(r.customerId)} /> },
        { h: "Amount", cls: "num", render: (r) => <b className="text-[13px]">{money(r.amount)}</b> },
        { h: "Reason", render: (r) => <span className="block max-w-[13rem] truncate text-xs">{r.reason}</span> },
        { h: "Refund to", render: (r) => <span className="text-xs">{REFUND_TO[r.method] || r.method}</span> },
        { h: "Status", render: (r) => <Chip kind="refund" status={r.status} /> },
        { h: "Requested", render: (r) => <span className="whitespace-nowrap text-xs text-muted">{ago(r.requestedAt)}</span> },
      ]}
      actions={[
        { id: "approve", icon: "ti-check", label: "Approve", primary: true, when: (r) => r.status === "requested", run: (r, api) => { r.status = "approved"; const o = order(r.orderId); if (o) addTimeline(o, "payment", "Refund approved", money(r.amount)); api.done(`${r.id} approved`); } },
        { id: "process", icon: "ti-receipt-refund", label: "Mark refunded", primary: true, when: (r) => r.status === "approved", run: (r, api) => { processRefund(r); api.done(`${money(r.amount)} refunded for #${r.orderId}`); } },
        {
          id: "reject", icon: "ti-x", label: "Reject", danger: true, when: (r) => ["requested", "approved"].includes(r.status),
          run: async (r, api) => {
            const v = await api.form({ title: "Reject " + r.id, sub: `Order #${r.orderId} · ${money(r.amount)}`, icon: "ti-x", tone: "clay", danger: true, submit: "Reject refund", submitIcon: "ti-x", fields: [{ id: "note", label: "Reason for rejecting", type: "textarea", required: true, max: 200, placeholder: "Shared with the customer" }] });
            if (!v) return;
            r.status = "rejected"; r.note = String(v.note); r.processedAt = new Date().toISOString();
            const o = order(r.orderId); if (o) addTimeline(o, "payment", "Refund rejected", String(v.note));
            api.done(`${r.id} rejected`, "info");
          },
        },
      ]}
      detail={(r, api) => {
        const o = order(r.orderId), c = customer(r.customerId);
        return {
          thumb: <span className="oc-ico tone-clay"><i className="ti ti-receipt-refund" /></span>, title: r.id, sub: `Order #${r.orderId} · ${cname(r.customerId)}`,
          body: (
            <>
              <div className="text-center"><p className="text-3xl font-extrabold tabular-nums text-ink">{money(r.amount)}</p><div className="mt-2"><Chip kind="refund" status={r.status} /></div></div>
              <Section title="Details">
                <DefList rows={[["Refund ID", r.id], ["Order", <OrderLink id={r.orderId} />], ["Customer", c ? <CustLink c={c} /> : "Guest"], ["Transaction", r.txnId || "—"], ["Reason", r.reason], ["Refund to", REFUND_TO[r.method] || r.method], ["Requested", fmtDate(r.requestedAt) + " · " + ago(r.requestedAt)], ["Processed", r.processedAt ? fmtDate(r.processedAt) : "—"], !!r.note && ["Note", r.note]]} />
              </Section>
              {o && <Section title="Order items"><OrderLines o={o} /></Section>}
            </>
          ),
          foot: (
            <>
              <ViewOrderLink id={r.orderId} />
              <span className="flex gap-2">
                {["requested", "approved"].includes(r.status) && <button type="button" className="btn-soft" onClick={() => void api.run("reject", r)}><i className="ti ti-x" />Reject</button>}
                {r.status === "requested" && <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("approve", r)}><i className="ti ti-check" />Approve</button>}
                {r.status === "approved" && <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("process", r)}><i className="ti ti-receipt-refund" />Mark refunded</button>}
              </span>
            </>
          ),
        };
      }}
      form={{
        title: () => "New refund", sub: () => "Refund a paid order, in full or in part.", icon: "ti-receipt-refund", add: "Create refund", canEdit: () => false,
        fields: newFields, toValues: () => ({}),
        defaults: () => ({ orderId: "", method: "original", reason: REASONS[0] }),
        validate: (v) => { const o = order(String(v.orderId)); return o && v.amount != null && Number(v.amount) > o.total ? { amount: `Cannot exceed the order total of ${money(o.total)}.` } : {}; },
        save: (v) => {
          const o = order(String(v.orderId));
          if (!o) return false;
          const rf = newRefund(o, { reason: String(v.reason), amount: Number(v.amount) || o.total, method: String(v.method) });
          return `${rf.id} created for ${money(rf.amount)}`;
        },
      }}
      csv={{ file: "refunds.csv", head: ["Refund", "Order", "Customer", "Amount", "Reason", "Refund to", "Status", "Requested", "Processed"], row: (r) => [r.id, r.orderId, cname(r.customerId), r.amount, r.reason, REFUND_TO[r.method] || r.method, r.status, r.requestedAt, r.processedAt || ""] }}
      empty={{ icon: "ti-receipt-refund", title: "No refunds found", text: "Refund requests from cancellations and returns land here." }}
    />
  );
}
