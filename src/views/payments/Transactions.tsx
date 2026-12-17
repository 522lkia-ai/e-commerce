"use no memo";
import { OrderLink, CustCell, CustLink, Chip, DateCell, DefList, ListPage, PayMethod, Section, Timeline, ORDER_ICONS, lastDays, type ListApi } from "@/components/shop";

import { PAY, customer, db, markPaid, newRefund, order, type Txn } from "@/core/data/shop";
import { notify } from "@/core/ui/feedback";
import { ago, fmtDate, money, moneyShort, pct } from "@/utils/format";
import { REASONS, cname, orderHref, recent, sum, time } from "./shared/helpers";
import { Dash, OrderLines, ViewOrderLink } from "./shared/parts";

const net = (t: Txn) => (t.status === "success" || t.status === "refunded" ? t.amount - t.fee : 0);
const gateways = () => [...new Set(db.txns.map((t) => t.gateway))].sort();

function settle(t: Txn, api: ListApi<Txn>, msg: string) {
  const o = order(t.orderId);
  if (!o) { notify.warn("The order for this payment no longer exists."); return; }
  markPaid(o);
  api.done(`${msg} · ${money(o.total)}`);
}

async function refundTxn(t: Txn, api: ListApi<Txn>) {
  const o = order(t.orderId);
  if (!o) { notify.warn("The order for this payment no longer exists."); return; }
  if (db.refunds.some((r) => r.orderId === o.id && ["requested", "approved"].includes(r.status))) { notify.warn("A refund is already in progress for this order."); return; }
  const v = await api.form({
    title: "Refund " + t.id, sub: `Order #${o.id} · ${money(t.amount)} paid`, icon: "ti-receipt-refund", submit: "Request refund", submitIcon: "ti-receipt-refund",
    fields: [{ id: "amount", label: "Refund amount", type: "number", prefix: "₹", required: true, min: 1, max: t.amount }, { id: "reason", label: "Reason", type: "select", options: REASONS, required: true }],
  }, { amount: t.amount, reason: REASONS[0] });
  if (!v) return;
  newRefund(o, { reason: String(v.reason), amount: Number(v.amount) });
  api.done(`Refund of ${money(Number(v.amount))} requested`);
}

/** Transactions (/transactions): every payment with gateway fees; mark paid, retry, refund. */
export default function Transactions() {
  return (
    <ListPage<Txn>
      group="payments" current="transactions" title="Payment Transactions" crumb="Transactions" groupTo="transactions" icon="ti-arrows-exchange"
      description="Every payment across your outlets and online store. Follow up on pending and failed attempts, issue refunds and keep an eye on gateway fees."
      pageKey="txns" noun="transaction" searchPlaceholder="Search transaction, order, customer or reference…"
      rows={() => db.txns}
      search={(t) => [t.id, t.ref, t.orderId, cname(t.customerId), t.detail, t.gateway].join(" ")}
      kpis={(all) => {
        const ok = all.filter((t) => t.status === "success" && recent(t.at)), bad = all.filter((t) => t.status === "failed");
        const done = all.filter((t) => ["success", "failed"].includes(t.status)), rate = pct(done.filter((t) => t.status === "success").length, done.length);
        return [
          { label: "Gross volume · 30d", text: moneyShort(sum(ok, (t) => t.amount)), icon: "ti-arrows-exchange", tone: "gold", delta: ok.length + " payments", deltaTone: "chip-sky", trend: lastDays(8, all.filter((t) => t.status === "success"), (t) => t.at, (t) => t.amount), note: "Successful payments" },
          { label: "Success rate", value: rate, suffix: "%", icon: "ti-circle-check", tone: "sage", delta: bad.length + " failed", deltaTone: bad.length ? "chip-down" : "chip-up", trend: [88, 91, 90, 93, 92, 94, rate], note: "Of completed attempts" },
          { label: "Fees paid", text: money(sum(all.filter((t) => recent(t.at)), (t) => t.fee)), icon: "ti-receipt-tax", tone: "sky", trend: lastDays(8, all, (t) => t.at, (t) => t.fee), note: "Gateway charges, 30 days" },
          { label: "Failed amount", text: moneyShort(sum(bad, (t) => t.amount)), icon: "ti-alert-triangle", tone: "clay", delta: bad.length + " attempts", deltaTone: "chip-down", trend: [1, 2, 1, 3, 2, 2, bad.length], note: "Worth following up" },
        ];
      }}
      tabs={[["success", "Success", (t) => t.status === "success"], ["pending", "Pending", (t) => t.status === "pending"], ["failed", "Failed", (t) => t.status === "failed"], ["refunded", "Refunded", (t) => t.status === "refunded"]]}
      filters={[
        { id: "method", label: "Payment method", all: "All methods", options: () => Object.entries(PAY).map(([k, v]) => [k, v.label] as [string, string]), test: (t, v) => t.method === v },
        { id: "gateway", label: "Gateway", all: "All gateways", options: gateways, test: (t, v) => t.gateway === v },
      ]}
      sorts={{
        newest: ["Newest first", (a, b) => time(b.at) - time(a.at)],
        "amount-desc": ["Amount: high to low", (a, b) => b.amount - a.amount],
        "amount-asc": ["Amount: low to high", (a, b) => a.amount - b.amount],
      }}
      columns={[
        { h: "Transaction", render: (t, api) => (<><button type="button" onClick={() => api.openDrawer(t.id)} className="block text-left text-[13px] font-bold text-ink hover:text-primary">{t.id}</button><p className="max-w-[11rem] truncate text-[11px] text-muted">{t.ref || "No gateway reference"}</p></>) },
        { h: "Order", render: (t) => <OrderLink id={t.orderId} /> },
        { h: "Customer", render: (t) => <CustCell c={customer(t.customerId)} /> },
        { h: "Method", render: (t) => (<><PayMethod method={t.method} />{t.detail ? <p className="text-[11px] text-muted">{t.detail}</p> : null}</>) },
        { h: "Gateway", render: (t) => <span className="text-xs">{t.gateway}</span> },
        { h: "Amount", cls: "num", render: (t) => <b className="text-[13px]">{money(t.amount)}</b> },
        { h: "Fee", cls: "num", render: (t) => (t.fee ? money(t.fee) : <Dash />) },
        { h: "Net", cls: "num", render: (t) => (net(t) ? money(net(t)) : <Dash />) },
        { h: "Status", render: (t) => <Chip kind="txn" status={t.status} /> },
        { h: "Date", render: (t) => <DateCell iso={t.at} /> },
      ]}
      minWidth="70rem"
      actions={[
        { id: "pay", icon: "ti-check", label: "Mark as paid", when: (t) => t.status === "pending", run: (t, api) => settle(t, api, "Payment marked as paid") },
        { id: "retry", icon: "ti-refresh", label: "Retry payment", when: (t) => t.status === "failed", run: (t, api) => settle(t, api, "Payment retried and captured") },
        { id: "refund", icon: "ti-receipt-refund", label: "Refund", when: (t) => t.status === "success", run: refundTxn },
        { id: "order", icon: "ti-external-link", label: "View order", href: (t) => orderHref(t.orderId) },
      ]}
      detail={(t, api) => {
        const o = order(t.orderId), p = (PAY as Record<string, { icon: string; label: string }>)[t.method] || { icon: "ti-coin", label: t.method }, c = customer(t.customerId);
        return {
          thumb: <span className="oc-ico tone-sky"><i className={`ti ${p.icon}`} /></span>, title: t.id, sub: `${p.label} · ${t.gateway}`,
          body: (
            <>
              <div className="text-center"><p className="text-3xl font-extrabold tabular-nums text-ink">{money(t.amount)}</p><div className="mt-2"><Chip kind="txn" status={t.status} /></div></div>
              <Section title="Details">
                <DefList rows={[["Transaction ID", t.id], ["Gateway reference", t.ref || "—"], ["Order", <OrderLink id={t.orderId} />], ["Customer", c ? <CustLink c={c} /> : "Guest"], ["Method", p.label + (t.detail ? " · " + t.detail : "")], ["Gateway", t.gateway], ["Gateway fee", money(t.fee)], ["Net amount", net(t) ? money(net(t)) : "—"], ["Date", fmtDate(t.at) + " · " + ago(t.at)]]} />
              </Section>
              {o && <Section title="Order items"><OrderLines o={o} /></Section>}
              {o && <Section title="Order activity"><Timeline events={o.timeline.slice(-5)} icons={ORDER_ICONS} /></Section>}
            </>
          ),
          foot: (
            <>
              <ViewOrderLink id={t.orderId} />
              <span className="flex gap-2">
                {t.status === "pending" && <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("pay", t)}><i className="ti ti-check" />Mark as paid</button>}
                {t.status === "failed" && <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("retry", t)}><i className="ti ti-refresh" />Retry payment</button>}
                {t.status === "success" && <button type="button" className="btn-soft" onClick={() => void api.run("refund", t)}><i className="ti ti-receipt-refund" />Refund</button>}
              </span>
            </>
          ),
        };
      }}
      csv={{ file: "transactions.csv", head: ["Transaction", "Reference", "Order", "Customer", "Method", "Gateway", "Amount", "Fee", "Net", "Status", "Date"], row: (t) => [t.id, t.ref, t.orderId, cname(t.customerId), PAY[t.method]?.label || t.method, t.gateway, t.amount, t.fee, net(t), t.status, t.at] }}
      empty={{ icon: "ti-arrows-exchange", title: "No transactions found", text: "Payments appear here as soon as orders are paid." }}
    />
  );
}
