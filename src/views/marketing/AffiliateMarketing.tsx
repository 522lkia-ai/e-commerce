"use no memo";
import { Avatar, Chip, DefList, ListPage, Metric, Section, type FormField } from "@/components/shop";
import { db, type Affiliate } from "@/core/data/shop";
import { fmtDate, money, moneyShort, num, pct } from "@/utils/format";
import { N, S, by, newId, trail } from "./shared/helpers";
import { CopyBtn } from "./shared/parts";

const owed = (a: Affiliate) => Math.max(0, a.earned - a.paid);
const refLink = (a: Affiliate) => `shop.example/?ref=${a.code}`;
const face = (a: Affiliate) => ({ id: a.id, name: a.name, avatar: "" });

const fields = (): FormField[] => [
  { id: "name", label: "Name", required: true, maxlength: 50 },
  { id: "email", label: "Email", type: "email", required: true },
  { id: "site", label: "Website or channel", placeholder: "example.com" },
  { id: "code", label: "Referral code", required: true, upper: true, maxlength: 16, validate: (v) => (/^[A-Za-z0-9_-]{3,16}$/.test(S(v)) ? "" : "Use 3–16 letters, numbers or dashes.") },
  { id: "commissionPct", label: "Commission", type: "number", min: 1, max: 40, suffix: "%", required: true },
  { id: "payoutMethod", label: "Payout method", type: "select", options: ["UPI", "Bank transfer"] },
  { id: "status", label: "Status", type: "select", options: [["active", "Active"], ["pending", "Pending approval"], ["suspended", "Suspended"]] },
];

/** Affiliate Marketing (/affiliate-marketing): partners with referral codes, approve/suspend, commission payouts. */
export default function AffiliateMarketing() {
  return (
    <ListPage<Affiliate>
      group="marketing" current="affiliateMarketing" title="Affiliate Marketing" groupTo="coupons" icon="ti-affiliate"
      description="Partners who send you customers for a commission. Approve applications, track referred sales and pay out what you owe."
      pageKey="affiliates" noun="affiliate" addLabel="Add affiliate" rows={() => db.affiliates} searchPlaceholder="Search name, code or site…" minWidth="66rem"
      empty={{ icon: "ti-affiliate", title: "No affiliates found", text: "Invite creators and publishers to earn commission on referred sales." }}
      kpis={(all) => {
        const top = [...all].sort((a, b) => b.earned - a.earned)[0];
        return [
          { label: "Active affiliates", value: all.filter((a) => a.status === "active").length, icon: "ti-users-group", tone: "sage", delta: `${all.filter((a) => a.status === "pending").length} pending`, deltaTone: "chip-gold", trend: trail(8), note: `${all.length} partners in total` },
          { label: "Affiliate sales", text: moneyShort(all.reduce((s, a) => s + a.sales, 0)), icon: "ti-coins", tone: "gold", trend: trail(400), note: `${num(all.reduce((s, a) => s + a.orders, 0))} referred orders` },
          { label: "Commission owed", text: moneyShort(all.reduce((s, a) => s + owed(a), 0)), icon: "ti-wallet", tone: "clay", note: "Earned and not yet paid out" },
          { label: "Top earner", text: top ? top.name : "—", icon: "ti-trophy", tone: "plum", delta: top ? moneyShort(top.earned) : "", deltaTone: "chip-gold", note: "By commission earned" },
        ];
      }}
      tabs={[["active", "Active", (r) => r.status === "active"], ["pending", "Pending approval", (r) => r.status === "pending"], ["suspended", "Suspended", (r) => r.status === "suspended"]]}
      sorts={{ sales: ["Highest sales", by((r) => r.sales)], earned: ["Most earned", by((r) => r.earned)], owed: ["Most owed", by(owed)], clicks: ["Most clicks", by((r) => r.clicks)], new: ["Newest first", by((r) => r.joinedAt)] }}
      search={(r) => `${r.name} ${r.code} ${r.site} ${r.email}`}
      columns={[
        {
          h: "Affiliate", render: (a, api) => (
            <div className="flex items-center gap-2.5">
              <Avatar c={face(a)} size="2.2rem" />
              <div className="min-w-0"><button type="button" className="block max-w-[11rem] truncate text-left text-[13px] font-bold text-ink hover:text-primary" onClick={() => api.openDrawer(a.id)}>{a.name}</button><p className="truncate text-[11px] text-muted">{a.site}</p></div>
            </div>
          ),
        },
        { h: "Referral code", render: (a) => <div className="flex items-center gap-1"><span className="code-pill !text-[11px]">{a.code}</span><CopyBtn text={refLink(a)} label="Copy link" /></div> },
        { h: "Rate", cls: "num", render: (a) => a.commissionPct + "%" },
        { h: "Clicks", cls: "num", render: (a) => num(a.clicks) },
        { h: "Orders", cls: "num", render: (a) => num(a.orders) },
        { h: "Conv.", cls: "num", render: (a) => (a.clicks ? pct(a.orders * 100, a.clicks) / 100 + "%" : "—") },
        { h: "Sales", cls: "num", render: (a) => moneyShort(a.sales) },
        { h: "Earned", cls: "num", render: (a) => moneyShort(a.earned) },
        { h: "Unpaid", cls: "num", render: (a) => (owed(a) ? <b className="text-amber-700">{money(owed(a))}</b> : <span className="text-muted">—</span>) },
        { h: "Status", render: (a) => <Chip kind="state" status={a.status} /> },
      ]}
      detail={(a, api) => ({
        thumb: <Avatar c={face(a)} size="2.8rem" />, title: a.name, sub: a.email,
        body: (
          <>
            <div className="flex items-center gap-2"><Chip kind="state" status={a.status} /><span className="text-xs text-muted">Joined {fmtDate(a.joinedAt)}</span></div>
            <dl className="grid grid-cols-3 gap-2"><Metric label="Sales" value={moneyShort(a.sales)} tone="gold" /><Metric label="Earned" value={moneyShort(a.earned)} tone="sage" /><Metric label="Unpaid" value={money(owed(a))} tone="clay" /></dl>
            <Section title="Referral">
              <DefList rows={[["Code", <span key="c" className="code-pill !text-[11px]">{a.code}</span>], ["Link", <>{refLink(a)} <CopyBtn text={refLink(a)} label="Copy link" /></>], ["Commission", a.commissionPct + "%"], ["Website", a.site], ["Payout method", a.payoutMethod]]} />
            </Section>
            <Section title="Performance">
              <DefList rows={[["Clicks", num(a.clicks)], ["Orders", num(a.orders)], ["Conversion rate", a.clicks ? ((a.orders / a.clicks) * 100).toFixed(2) + "%" : "—"], ["Average order", a.orders ? money(a.sales / a.orders) : "—"], ["Paid out", money(a.paid)]]} />
            </Section>
          </>
        ),
        foot: (
          <>
            <span className="text-[11px] text-muted">{money(owed(a))} owed</span>
            <div className="flex gap-2">
              {a.status === "pending" && <button type="button" className="btn-soft" onClick={() => void api.run("approve", a)}><i className="ti ti-check" />Approve</button>}
              {a.status === "active" && owed(a) > 0 && <button type="button" className="btn-soft" onClick={() => void api.run("payout", a)}><i className="ti ti-cash" />Pay out</button>}
              <button type="button" className="btn-soft" onClick={() => void api.run("edit", a)}><i className="ti ti-pencil" />Edit</button>
            </div>
          </>
        ),
      })}
      actions={[
        { id: "approve", icon: "ti-check", label: "Approve", primary: true, when: (a) => a.status === "pending", run: (a, api) => { a.status = "active"; api.done(`${a.name} approved`); } },
        {
          id: "payout", icon: "ti-cash", label: "Pay out", when: (a) => a.status === "active" && owed(a) > 0,
          run: async (a, api) => {
            const max = owed(a);
            const v = await api.form({
              title: "Pay out commission", sub: `${a.name} · ${money(max)} owed via ${a.payoutMethod}`, icon: "ti-cash", size: "sm", submit: "Pay out",
              fields: [{ id: "amt", label: "Amount", type: "number", min: 1, prefix: "₹", required: true, validate: (x) => (N(x) > max ? `You can pay at most ${money(max)}.` : "") }],
            }, { amt: max });
            if (!v) return;
            a.paid += N(v.amt);
            api.done(`${money(N(v.amt))} paid to ${a.name}`);
          },
        },
        {
          id: "suspend", icon: "ti-ban", label: "Suspend", when: (a) => a.status === "active",
          run: async (a, api) => {
            if (await api.confirm({ title: `Suspend ${a.name}?`, message: "Their links stop earning commission until reactivated.", confirm: "Suspend", tone: "warning", icon: "ti-ban" })) { a.status = "suspended"; api.done(`${a.name} suspended`, "info"); }
          },
        },
        { id: "reactivate", icon: "ti-player-play", label: "Reactivate", when: (a) => a.status === "suspended", run: (a, api) => { a.status = "active"; api.done(`${a.name} reactivated`); } },
      ]}
      form={{
        title: (a) => (a ? `Edit ${a.name}` : "Add affiliate"), sub: () => "Set the referral code and commission rate.", icon: "ti-affiliate", add: "Add affiliate",
        defaults: () => ({ commissionPct: 8, payoutMethod: "UPI", status: "active" }),
        toValues: (a) => ({ name: a.name, email: a.email, site: a.site, code: a.code, commissionPct: a.commissionPct, payoutMethod: a.payoutMethod, status: a.status }),
        fields,
        validate: (v, a) => (db.affiliates.some((x) => x.id !== a?.id && x.code.toUpperCase() === S(v.code).toUpperCase()) ? { code: "This code is already taken." } : {}),
        save: (v, a) => {
          const data = { name: S(v.name), email: S(v.email), site: S(v.site), code: S(v.code).toUpperCase(), commissionPct: N(v.commissionPct), payoutMethod: S(v.payoutMethod), status: S(v.status) as Affiliate["status"] };
          if (a) { Object.assign(a, data); a.earned = Math.max(a.earned, Math.round((a.sales * a.commissionPct) / 100)); return `${a.name} updated`; }
          const now = new Date().toISOString();
          db.affiliates.unshift({ id: newId("af"), clicks: 0, orders: 0, sales: 0, earned: 0, paid: 0, joinedAt: now, createdAt: now, ...data });
          return `${data.name} added`;
        },
      }}
      del={{ title: (a) => `Remove ${a.name}?`, message: () => "Only affiliates that have not earned anything can be removed.", confirm: "Remove", when: (a) => a.status === "pending" || a.earned === 0, run: (a) => { db.affiliates = db.affiliates.filter((x) => x.id !== a.id); return "Affiliate removed"; } }}
      csv={{ file: "affiliates.csv", head: ["Name", "Email", "Code", "Commission %", "Clicks", "Orders", "Sales", "Earned", "Paid", "Owed", "Status"], row: (a) => [a.name, a.email, a.code, a.commissionPct, a.clicks, a.orders, a.sales, a.earned, a.paid, owed(a), a.status] }}
    />
  );
}
