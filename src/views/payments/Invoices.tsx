"use no memo";
import { Chip, CustCell, DefList, ListPage, OrderLink, Section, lastDays } from "@/components/shop";
import { STORE, customer, db, markPaid, order, type Invoice } from "@/core/data/shop";
import { notify } from "@/core/ui/feedback";
import { fmtDate, money, moneyShort, pct } from "@/utils/format";
import { cname, sum, time } from "./shared/helpers";
import { OrderLines } from "./shared/parts";
import { printInvoice, taxSplit } from "./shared/invoicePrint";

const live = (i: Invoice) => !["void", "credited"].includes(i.status);
const open = (i: Invoice) => ["unpaid", "overdue"].includes(i.status);

/** Invoices (/invoices): GST invoices with mark paid, reminders, void and print. */
export default function Invoices() {
  return (
    <ListPage<Invoice>
      group="payments" current="invoices" title="Sales Invoices" crumb="Invoices" groupTo="transactions" icon="ti-file-invoice"
      description="GST invoices raised for every accepted order. Chase unpaid and overdue invoices, mark payments and print copies for customers."
      pageKey="invoices" noun="invoice" searchPlaceholder="Search invoice, order or customer…"
      rows={() => db.invoices}
      search={(i) => [i.id, i.orderId, cname(i.customerId)].join(" ")}
      kpis={(all) => {
        const l = all.filter(live), out = l.filter(open), od = all.filter((i) => i.status === "overdue"), paid = all.filter((i) => i.status === "paid");
        return [
          { label: "Billed", text: moneyShort(sum(l, (i) => i.amount)), icon: "ti-file-invoice", tone: "gold", delta: l.length + " invoices", deltaTone: "chip-sky", trend: lastDays(8, l, (i) => i.issuedAt, (i) => i.amount), note: "Excluding voids and credit notes" },
          { label: "Collected", text: moneyShort(sum(paid, (i) => i.amount)), icon: "ti-circle-check", tone: "sage", delta: pct(paid.length, l.length) + "%", trend: lastDays(8, paid, (i) => i.issuedAt, (i) => i.amount), note: `${paid.length} paid invoices` },
          { label: "Outstanding", text: moneyShort(sum(out, (i) => i.amount)), icon: "ti-hourglass", tone: "sky", delta: out.length + " open", deltaTone: "chip-gold", trend: [3, 4, 3, 5, 4, 4, out.length], note: "Unpaid and overdue" },
          { label: "Overdue", text: moneyShort(sum(od, (i) => i.amount)), icon: "ti-alert-triangle", tone: "clay", delta: od.length + " late", deltaTone: od.length ? "chip-down" : "chip-up", trend: [1, 1, 2, 2, 3, 2, od.length], note: "Past their due date" },
        ];
      }}
      tabs={[["paid", "Paid", (i) => i.status === "paid"], ["unpaid", "Unpaid", (i) => i.status === "unpaid"], ["overdue", "Overdue", (i) => i.status === "overdue"], ["credited", "Credit notes", (i) => i.status === "credited"]]}
      filters={[{ id: "terms", label: "Payment terms", all: "All terms", options: () => ["Due on receipt", "Net 15"], test: (i, v) => i.terms === v }]}
      sorts={{
        newest: ["Newest first", (a, b) => time(b.issuedAt) - time(a.issuedAt)],
        "amount-desc": ["Amount: high to low", (a, b) => b.amount - a.amount],
        due: ["Due date", (a, b) => time(a.dueAt) - time(b.dueAt)],
      }}
      columns={[
        { h: "Invoice", render: (i, api) => <button type="button" onClick={() => api.openDrawer(i.id)} className="text-[13px] font-bold text-ink hover:text-primary">{i.id}</button> },
        { h: "Order", render: (i) => <OrderLink id={i.orderId} /> },
        { h: "Customer", render: (i) => <CustCell c={customer(i.customerId)} /> },
        { h: "Issued", render: (i) => <span className="whitespace-nowrap text-xs">{fmtDate(i.issuedAt)}</span> },
        { h: "Due", render: (i) => (<><span className={`whitespace-nowrap text-xs ${i.status === "overdue" ? "font-bold text-danger" : ""}`}>{fmtDate(i.dueAt)}</span><p className="text-[11px] text-muted">{i.terms}</p></>) },
        { h: "Amount", cls: "num", render: (i) => <b className="text-[13px]">{money(i.amount)}</b> },
        { h: "GST", cls: "num", render: (i) => money(i.tax) },
        { h: "Status", render: (i) => <Chip kind="invoice" status={i.status} /> },
      ]}
      actions={[
        {
          id: "pay", icon: "ti-check", label: "Mark paid", when: open,
          run: (i, api) => {
            const o = order(i.orderId);
            if (!o) { notify.warn("The order for this invoice no longer exists."); return; }
            markPaid(o); i.status = "paid";
            api.done(`${i.id} marked as paid`);
          },
        },
        { id: "remind", icon: "ti-bell-ringing", label: "Send reminder", when: open, run: (i, api) => api.toast(`Reminder for ${i.id} sent to ${cname(i.customerId)}`, "info") },
        { id: "print", icon: "ti-printer", label: "Print invoice", run: (i) => printInvoice(i) },
        {
          id: "void", icon: "ti-ban", label: "Void", danger: true, when: open,
          run: async (i, api) => {
            if (!(await api.confirm({ title: `Void ${i.id}?`, message: "The invoice is cancelled and no longer counts as a receivable.", confirm: "Void invoice", icon: "ti-ban" }))) return;
            i.status = "void";
            api.done(`${i.id} voided`, "danger");
          },
        },
      ]}
      detail={(i, api) => {
        const o = order(i.orderId), c = customer(i.customerId);
        return {
          thumb: <span className="oc-ico tone-gold"><i className="ti ti-file-invoice" /></span>, title: i.id, sub: `Order #${i.orderId} · ${cname(i.customerId)}`,
          body: (
            <>
              <div className="text-center"><p className="text-3xl font-extrabold tabular-nums text-ink">{money(i.amount)}</p><div className="mt-2"><Chip kind="invoice" status={i.status} /></div></div>
              <div className="rounded-2xl border border-line p-4 text-xs">
                <div className="flex justify-between gap-3">
                  <div><b className="text-sm text-ink">{STORE.name}</b><p className="text-muted">{STORE.city}, {STORE.state} {STORE.pin}<br />GSTIN {STORE.gstin}</p></div>
                  <div className="text-right"><p className="text-muted">Bill to</p><b className="text-ink">{c ? c.name : "Guest"}</b><p className="text-muted">{o ? o.ship.address.city + ", " + o.ship.address.state : ""}</p></div>
                </div>
              </div>
              <Section title="Details"><DefList rows={[["Issued", fmtDate(i.issuedAt)], ["Due", fmtDate(i.dueAt) + " · " + i.terms], ["Order", <OrderLink id={i.orderId} />]]} /></Section>
              {o && (
                <>
                  <Section title="Items"><OrderLines o={o} /></Section>
                  <div className="space-y-1.5 rounded-2xl border border-line p-4">
                    <div className="sumrow"><span>Subtotal</span><b>{money(o.subtotal)}</b></div>
                    {o.discount ? <div className="sumrow"><span>Discount</span><b>−{money(o.discount)}</b></div> : null}
                    <div className="sumrow"><span>Shipping</span><b>{o.shipFee ? money(o.shipFee) : "Free"}</b></div>
                    <div className="sumrow"><span>Taxable value</span><b>{money(o.total - o.tax)}</b></div>
                    {taxSplit(o, c).map(([l, v]) => <div key={l} className="sumrow"><span>{l} · included</span><b>{money(v)}</b></div>)}
                    <div className="sumrow is-total"><span>Total</span><b>{money(o.total)}</b></div>
                  </div>
                </>
              )}
            </>
          ),
          foot: (
            <>
              <button type="button" className="btn-soft" onClick={() => void api.run("print", i)}><i className="ti ti-printer" />Print</button>
              <span className="flex gap-2">
                {open(i) && (
                  <>
                    <button type="button" className="btn-soft" onClick={() => void api.run("remind", i)}><i className="ti ti-bell-ringing" />Remind</button>
                    <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("pay", i)}><i className="ti ti-check" />Mark paid</button>
                  </>
                )}
              </span>
            </>
          ),
        };
      }}
      csv={{ file: "invoices.csv", head: ["Invoice", "Order", "Customer", "Issued", "Due", "Terms", "Amount", "GST", "Status"], row: (i) => [i.id, i.orderId, cname(i.customerId), i.issuedAt, i.dueAt, i.terms, i.amount, i.tax, i.status] }}
      empty={{ icon: "ti-file-invoice", title: "No invoices found", text: "Invoices are raised when an order is accepted." }}
    />
  );
}
