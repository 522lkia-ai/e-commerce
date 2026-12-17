"use no memo";
import { useState } from "react";
import { Chip, ListPage, daysFrom, fromInputDate, toInputDate, type FormField } from "@/components/shop";
import { db, type GiftCard } from "@/core/data/shop";
import { notify } from "@/core/ui/feedback";
import { fmtDate, money, moneyShort, pct } from "@/utils/format";
import { DAYMS, N, S, by, copyAndToast, newId, trail } from "./shared/helpers";
import { CopyBtn, TrackBar } from "./shared/parts";

function syncCards(): GiftCard[] {
  const t = Date.now();
  db.giftCards.forEach((g) => {
    if (g.status === "disabled") return;
    if (g.status === "active" && +new Date(g.expiresAt) < t) g.status = "expired";
    else if (g.status === "active" && g.balance <= 0) g.status = "redeemed";
  });
  return db.giftCards;
}
/** Unique code like GC-7KQM-2WXP (no 0/O/1/I so it reads cleanly at the counter). */
function newGiftCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", part = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  let code: string;
  do { code = `GC-${part()}-${part()}`; } while (db.giftCards.some((g) => g.code === code));
  return code;
}
const maskCode = (c: string) => c.slice(0, 3) + "••••-" + c.slice(-4);

/** Masked code with a show/hide toggle and a copy button. */
function CodeCell({ code }: { code: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex items-center gap-1">
      <span className="code-pill !text-[11px]">{show ? code : maskCode(code)}</span>
      <button type="button" className="ibtn !size-6 !text-sm" aria-label={show ? "Hide code" : "Show code"} aria-pressed={show} title="Show or hide code" onClick={() => setShow(!show)}><i className={`ti ${show ? "ti-eye-off" : "ti-eye"}`} /></button>
      <CopyBtn text={code} />
    </div>
  );
}

const fields = (): FormField[] => [
  { id: "amount", label: "Value", type: "number", min: 100, max: 50000, prefix: "₹", required: true },
  { id: "expiresAt", label: "Expires", type: "date", required: true },
  { id: "recipientName", label: "Recipient name", required: true, maxlength: 50 },
  { id: "recipientEmail", label: "Recipient email", type: "email", required: true },
  { id: "issuedTo", label: "Purchased by", type: "select", placeholder: "Walk-in / not linked", options: () => [["", "Walk-in / not linked"], ...db.customers.map((c) => [c.id, c.name] as const)] },
  { id: "channel", label: "Sold through", type: "select", options: [["pos", "POS counter"], ["online", "Online"]] },
  { id: "message", label: "Message", type: "textarea", rows: 2, max: 140, placeholder: "Optional note on the card" },
];

/** Gift Cards (/gift-cards): issue cards with a generated code, top up, disable/enable, resend; liability KPIs. */
export default function GiftCards() {
  return (
    <ListPage<GiftCard>
      group="marketing" current="giftCards" title="Gift Cards" groupTo="coupons" icon="ti-gift"
      description="Issue prepaid gift cards at the counter or online, top them up and keep an eye on the balance you owe customers."
      pageKey="gift-cards" noun="gift card" addLabel="Issue gift card" rows={syncCards} searchPlaceholder="Search code, recipient or email…" minWidth="62rem"
      empty={{ icon: "ti-gift-off", title: "No gift cards found", text: "Issue a gift card to a customer or recipient." }}
      kpis={(all) => {
        const act = all.filter((g) => g.status === "active"), liab = act.reduce((s, g) => s + g.balance, 0);
        return [
          { label: "Cards issued", value: all.length, icon: "ti-gift", tone: "plum", trend: trail(all.length), note: `${act.length} active` },
          { label: "Outstanding balance", text: moneyShort(liab), icon: "ti-scale", tone: "gold", delta: "Liability", deltaTone: "chip-gold", note: "Unspent on active cards" },
          { label: "Redeemed value", text: moneyShort(all.reduce((s, g) => s + (g.amount - g.balance), 0)), icon: "ti-receipt-2", tone: "sage", trend: trail(50), note: "Spent at checkout" },
          { label: "Expiring in 30 days", value: act.filter((g) => daysFrom(g.expiresAt) <= 30).length, icon: "ti-hourglass", tone: "clay", note: "Remind recipients to use them" },
        ];
      }}
      tabs={[["active", "Active", (r) => r.status === "active"], ["redeemed", "Redeemed", (r) => r.status === "redeemed"], ["expired", "Expired", (r) => r.status === "expired"], ["disabled", "Disabled", (r) => r.status === "disabled"]]}
      filters={[{ id: "channel", label: "Channel", all: "All channels", options: [["pos", "POS counter"], ["online", "Online"]], test: (r, v) => r.channel === v }]}
      sorts={{ new: ["Newest first", by((r) => r.issuedAt)], amount: ["Highest value", by((r) => r.amount)], bal: ["Highest balance", by((r) => r.balance)], exp: ["Expiring soon", by((r) => r.expiresAt, 1)] }}
      search={(r) => `${r.code} ${r.recipientName} ${r.recipientEmail}`}
      columns={[
        { h: "Code", render: (g) => <CodeCell code={g.code} /> },
        { h: "Value", cls: "num", render: (g) => <b>{money(g.amount)}</b> },
        { h: "Balance", render: (g) => <div className="w-28"><div className="text-[11px]"><b className="tabular-nums text-ink">{money(g.balance)}</b></div><TrackBar p={pct(g.balance, g.amount)} /></div> },
        { h: "Recipient", render: (g) => <><p className="text-xs font-semibold text-ink">{g.recipientName}</p><p className="max-w-[12rem] truncate text-[11px] text-muted">{g.recipientEmail}</p></> },
        { h: "Issued", render: (g) => <><p className="whitespace-nowrap text-xs">{fmtDate(g.issuedAt)}</p><p className="text-[11px] text-muted">{g.channel === "pos" ? "POS counter" : "Online"}</p></> },
        {
          h: "Expires", render: (g) => {
            const d = daysFrom(g.expiresAt);
            return <><p className={`whitespace-nowrap text-xs ${g.status === "active" && d <= 30 ? "font-bold text-danger" : ""}`}>{fmtDate(g.expiresAt)}</p>{g.status === "active" && <p className="text-[11px] text-muted">{d}d left</p>}</>;
          },
        },
        { h: "Status", render: (g) => <Chip kind="state" status={g.status} label={g.status === "disabled" ? "Disabled" : undefined} /> },
      ]}
      actions={[
        { id: "resend", icon: "ti-send", label: "Resend to recipient", when: (g) => g.status === "active", run: (g) => { notify.info(`Gift card emailed to ${g.recipientEmail}`); } },
        {
          id: "topup", icon: "ti-circle-plus", label: "Add balance", when: (g) => g.status === "active" || g.status === "redeemed",
          run: async (g, api) => {
            const v = await api.form({ title: "Add balance", sub: `${maskCode(g.code)} · currently ${money(g.balance)}`, icon: "ti-circle-plus", size: "sm", submit: "Add balance", fields: [{ id: "amt", label: "Amount to add", type: "number", min: 1, prefix: "₹", required: true }] }, { amt: 500 });
            if (!v) return;
            const amt = N(v.amt);
            g.balance += amt; g.amount += amt;
            if (g.status === "redeemed") g.status = "active";
            api.done(`${money(amt)} added to the card`);
          },
        },
        { id: "copy", icon: "ti-copy", label: "Copy code", run: (g) => { void copyAndToast(g.code); } },
        {
          id: "disable", icon: "ti-ban", label: "Disable", when: (g) => g.status === "active",
          run: async (g, api) => {
            if (await api.confirm({ title: "Disable this gift card?", message: "It can no longer be used at checkout. You can enable it again later.", confirm: "Disable", tone: "warning", icon: "ti-ban" })) { g.status = "disabled"; api.done("Gift card disabled", "info"); }
          },
        },
        { id: "enable", icon: "ti-circle-check", label: "Enable", when: (g) => g.status === "disabled", run: (g, api) => { g.status = g.balance > 0 ? "active" : "redeemed"; api.done("Gift card enabled"); } },
      ]}
      form={{
        title: () => "Issue gift card", sub: () => "A unique code is generated and emailed to the recipient.", icon: "ti-gift", add: "Issue card", size: "lg", canEdit: () => false,
        defaults: () => ({ amount: 1000, channel: "pos", expiresAt: toInputDate(new Date(Date.now() + 365 * DAYMS).toISOString()) }),
        toValues: () => ({}),
        fields,
        validate: (v) => (v.expiresAt && fromInputDate(S(v.expiresAt), true) < new Date().toISOString() ? { expiresAt: "Choose a future date." } : {}),
        save: (v) => {
          const now = new Date().toISOString(), code = newGiftCode();
          db.giftCards.unshift({
            id: newId("gc"), code, amount: N(v.amount), balance: N(v.amount), issuedTo: S(v.issuedTo), recipientName: S(v.recipientName), recipientEmail: S(v.recipientEmail), message: S(v.message),
            issuedAt: now, expiresAt: fromInputDate(S(v.expiresAt), true), status: "active", channel: S(v.channel) as GiftCard["channel"], createdAt: now,
          });
          return `Gift card ${code} issued`;
        },
      }}
      del={{ title: (g) => `Delete ${maskCode(g.code)}?`, when: (g) => g.status !== "active", confirm: "Delete card", run: (g) => { db.giftCards = db.giftCards.filter((x) => x.id !== g.id); return "Gift card deleted"; } }}
      csv={{ file: "gift-cards.csv", head: ["Code", "Value", "Balance", "Recipient", "Email", "Issued", "Expires", "Channel", "Status"], row: (g) => [g.code, g.amount, g.balance, g.recipientName, g.recipientEmail, g.issuedAt.slice(0, 10), g.expiresAt.slice(0, 10), g.channel, g.status] }}
    />
  );
}
