"use no memo";
import { Chip, DefList, ListPage, Section } from "@/components/shop";
import { PAY, db, type Payout, type Txn } from "@/core/data/shop";
import { download, toCSV } from "@/utils/csv";
import { fmtDate, money, moneyShort, pct } from "@/utils/format";
import { recent, sum, time } from "./shared/helpers";

const ONLINE = (t: Txn) => t.status === "success" && !["cash", "cod", "giftcard"].includes(t.method);

/** Downloads the payout statement as CSV and returns how many transactions it lists. */
function statement(p: Payout): number {
  const rows = db.txns.filter((t) => ONLINE(t) && new Date(t.at) > new Date(p.periodFrom) && new Date(t.at) <= new Date(p.periodTo));
  const out: (string | number)[][] = [["Statement", p.id], ["Period", fmtDate(p.periodFrom) + " to " + fmtDate(p.periodTo)], ["Gross", p.gross], ["Fees", p.fees], ["Refunds", p.refunds], ["Net payout", p.net], [], ["Transaction", "Order", "Method", "Amount", "Fee", "Net"]];
  rows.forEach((t) => out.push([t.id, t.orderId, PAY[t.method]?.label || t.method, t.amount, t.fee, t.amount - t.fee]));
  download(`statement-${p.id}.csv`, toCSV(out));
  return rows.length;
}

/** Payouts (/payouts): gateway settlements to the bank; mark paid, retry, download statement. */
export default function Payouts() {
  return (
    <ListPage<Payout>
      group="payments" current="payouts" title="Bank Payouts" crumb="Payouts" groupTo="transactions" icon="ti-building-bank"
      description="Weekly settlements from your payment gateways to your bank account, with fees and refunds already deducted."
      pageKey="payouts" noun="payout" searchPlaceholder="Search payout ID or UTR…"
      rows={() => db.payouts}
      search={(p) => [p.id, p.utr, p.bank].join(" ")}
      kpis={(all) => {
        const next = all.find((p) => p.status === "scheduled"), open = all.filter((p) => ["scheduled", "processing"].includes(p.status)), paid = all.filter((p) => p.status === "paid" && recent(p.paidAt));
        return [
          { label: "Next payout", text: next ? moneyShort(next.net) : "—", icon: "ti-building-bank", tone: "gold", delta: next ? fmtDate(next.expectedAt) : "", deltaTone: "chip-sky", trend: all.slice().reverse().map((p) => p.net), note: "Scheduled settlement" },
          { label: "Paid · 30d", text: moneyShort(sum(paid, (p) => p.net)), icon: "ti-circle-check", tone: "sage", delta: paid.length + " payouts", trend: [3, 4, 4, 5, 4, 5, paid.length], note: "Settled to your bank" },
          { label: "Pending balance", text: moneyShort(sum(open, (p) => p.net)), icon: "ti-hourglass", tone: "sky", delta: open.length + " batches", deltaTone: "chip-gold", note: "Scheduled and processing" },
          { label: "Fees deducted", text: moneyShort(sum(all, (p) => p.fees)), icon: "ti-receipt-tax", tone: "clay", delta: pct(sum(all, (p) => p.fees), sum(all, (p) => p.gross)) + "% of gross", deltaTone: "chip-muted", trend: all.slice().reverse().map((p) => p.fees), note: "Across all payouts" },
        ];
      }}
      tabs={[["scheduled", "Scheduled", (p) => p.status === "scheduled"], ["processing", "Processing", (p) => p.status === "processing"], ["paid", "Paid", (p) => p.status === "paid"], ["failed", "Failed", (p) => p.status === "failed"]]}
      sorts={{
        newest: ["Newest first", (a, b) => time(b.periodTo) - time(a.periodTo)],
        "net-desc": ["Net: high to low", (a, b) => b.net - a.net],
      }}
      columns={[
        { h: "Payout", render: (p, api) => <button type="button" onClick={() => api.openDrawer(p.id)} className="text-[13px] font-bold text-ink hover:text-primary">{p.id}</button> },
        { h: "Period", render: (p) => <span className="whitespace-nowrap text-xs">{fmtDate(p.periodFrom)} – {fmtDate(p.periodTo)}</span> },
        { h: "Gross", cls: "num", render: (p) => money(p.gross) },
        { h: "Fees", cls: "num", render: (p) => money(p.fees) },
        { h: "Refunds", cls: "num", render: (p) => money(p.refunds) },
        { h: "Net payout", cls: "num", render: (p) => <b className="text-[13px]">{money(p.net)}</b> },
        { h: "Bank", render: (p) => <span className="text-xs">{p.bank}</span> },
        { h: "Status", render: (p) => <Chip kind="state" status={p.status} /> },
        { h: "Expected / paid", render: (p) => (<><span className="whitespace-nowrap text-xs">{fmtDate(p.status === "paid" ? p.paidAt : p.expectedAt)}</span>{p.utr ? <p className="text-[11px] text-muted">UTR {p.utr}</p> : null}</>) },
      ]}
      minWidth="66rem"
      actions={[
        { id: "pay", icon: "ti-check", label: "Mark paid", when: (p) => ["scheduled", "processing"].includes(p.status), run: (p, api) => { Object.assign(p, { status: "paid", paidAt: new Date().toISOString(), utr: "HDFCR" + String(Math.floor(1e10 + Math.random() * 9e10)) }); api.done(`${p.id} paid · ${money(p.net)}`); } },
        { id: "retry", icon: "ti-refresh", label: "Retry payout", primary: true, when: (p) => p.status === "failed", run: (p, api) => { Object.assign(p, { status: "processing", note: "", expectedAt: new Date(Date.now() + 864e5).toISOString() }); api.done(`${p.id} retried, expected tomorrow`, "info"); } },
        { id: "statement", icon: "ti-download", label: "Download statement", run: (p, api) => api.toast(`Statement exported with ${statement(p)} transactions`, "info") },
      ]}
      detail={(p, api) => ({
        thumb: <span className="oc-ico tone-sky"><i className="ti ti-building-bank" /></span>, title: p.id, sub: `${fmtDate(p.periodFrom)} – ${fmtDate(p.periodTo)}`,
        body: (
          <>
            <div className="text-center"><p className="text-3xl font-extrabold tabular-nums text-ink">{money(p.net)}</p><div className="mt-2"><Chip kind="state" status={p.status} /></div></div>
            {p.note ? <p className="rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger" role="alert">{p.note}</p> : null}
            <Section title="Breakdown">
              <div className="space-y-1.5 rounded-2xl border border-line p-4">
                <div className="sumrow"><span>Gross sales</span><b>{money(p.gross)}</b></div>
                <div className="sumrow"><span>Gateway fees</span><b>−{money(p.fees)}</b></div>
                <div className="sumrow"><span>Refunds</span><b>−{money(p.refunds)}</b></div>
                <div className="sumrow is-total"><span>Net payout</span><b>{money(p.net)}</b></div>
              </div>
            </Section>
            <Section title="Settlement"><DefList rows={[["Bank account", p.bank], ["Expected", fmtDate(p.expectedAt)], ["Paid on", p.paidAt ? fmtDate(p.paidAt) : "—"], ["UTR", p.utr || "—"]]} /></Section>
          </>
        ),
        foot: (
          <>
            <button type="button" className="btn-soft" onClick={() => void api.run("statement", p)}><i className="ti ti-download" />Statement</button>
            <span className="flex gap-2">
              {["scheduled", "processing"].includes(p.status) && <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("pay", p)}><i className="ti ti-check" />Mark paid</button>}
              {p.status === "failed" && <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("retry", p)}><i className="ti ti-refresh" />Retry payout</button>}
            </span>
          </>
        ),
      })}
      csv={{ file: "payouts.csv", head: ["Payout", "From", "To", "Gross", "Fees", "Refunds", "Net", "Bank", "Status", "UTR", "Expected", "Paid"], row: (p) => [p.id, p.periodFrom, p.periodTo, p.gross, p.fees, p.refunds, p.net, p.bank, p.status, p.utr, p.expectedAt, p.paidAt] }}
      empty={{ icon: "ti-building-bank", title: "No payouts yet", text: "Settlements to your bank account show up here." }}
    />
  );
}
