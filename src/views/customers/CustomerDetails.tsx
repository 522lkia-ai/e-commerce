"use no memo";
import { useEffect, useReducer, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ModuleHero from "@/components/module/ModuleHero";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { Avatar, Chip, useFormDialog, type FormField } from "@/components/shop";
import { all_routes } from "@/routes/all_routes";
import { STATES, commit, customer, customerStats, db, uid } from "@/core/data/shop";
import { useShop } from "@/hooks/useShop";
import { notify } from "@/core/ui/feedback";
import { ago, fmtDate, money, num } from "@/utils/format";
import GroupChips from "./shared/GroupChips";
import { SOURCES, hasGroups, str } from "./shared/common";
import { insightsOf, eventsOf, trendOf, TIERS, type Insights, type Range } from "./shared/insights";
import { AddressesPanel, Card, CopyBtn, Feed, FeedCard, NotesPanel, OrderTable, PaymentsPanel, WishlistPanel, flush, link } from "./shared/panels";
import { Overview, type Handlers } from "./shared/overview";
import FldSelect from "@/components/prime/FldSelect";

type Tone = "success" | "danger" | "warning" | "info";
const toast = (msg: string, tone: Tone = "success") => {
  if (tone === "danger") notify.error(msg); else if (tone === "warning") notify.warn(msg); else if (tone === "info") notify.info(msg); else notify.success(msg);
};

const profileFields: FormField[] = [
  { id: "name", label: "Full name", required: true, span: 2 }, { id: "email", label: "Email", type: "email", required: true }, { id: "phone", label: "Phone", type: "tel" },
  { id: "city", label: "City" }, { id: "state", label: "State", type: "select", options: STATES }, { id: "dob", label: "Date of birth", type: "date" },
  { id: "source", label: "Acquired via", type: "select", options: SOURCES },
  { id: "points", label: "Reward points", type: "number", min: 0 }, { id: "mEmail", label: "Email marketing", type: "switch" }, { id: "mSms", label: "SMS marketing", type: "switch" },
];
const addrFields: FormField[] = [
  { id: "label", label: "Label", required: true, placeholder: "Home, Office…" }, { id: "pin", label: "PIN code", maxlength: 6 }, { id: "line", label: "Address", required: true, span: 2 },
  { id: "city", label: "City", required: true }, { id: "state", label: "State", type: "select", options: STATES }, { id: "isDefault", label: "Default address", type: "switch" },
];
const TABS: [string, string][] = [["overview", "Overview"], ["orders", "Orders"], ["activity", "Activity"], ["payments", "Payments"], ["addresses", "Addresses"], ["wishlist", "Wishlist"], ["reviews", "Reviews"], ["notes", "Notes"]];

/** Customer Details (/customer-details?id=): profile header, KPIs and the Overview / Orders / Activity / Payments / Addresses / Wishlist / Reviews / Notes tabs. */
export default function CustomerDetails() {
  useShop();
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const [ask, formNode] = useFormDialog();
  const [sp, setSp] = useSearchParams();
  const [tab, setTab] = useState("overview");
  const [trendPick, setTrendPick] = useState<Range | "">("");   // chart range chosen by the user (empty = the first range that has orders)

  const byId = (id: string | null) => (id ? customer(id) : undefined);
  const best = () => [...db.customers].sort((a, b) => customerStats(b.id).spent - customerStats(a.id).spent)[0];
  const c = byId(sp.get("id")) || best();
  const cid = c?.id;
  useEffect(() => { if (cid && sp.get("id") !== cid) setSp({ id: cid }, { replace: true }); });   // the URL always names the customer shown

  const hero = (id?: string) => (
    <ModuleHero group="customers" current="customerDetails" title="Customer Details" icon="ti-user-circle" groupTo="customers"
      description="The full picture of one customer: loyalty tier, health score, spending, favourite products, payments, activity and notes, with quick actions."
      actions={<div className="no-print flex flex-wrap items-center gap-2"><Link to={id ? `${all_routes.orders}?customer=${id}` : all_routes.orders} className="btn-soft" id="orders-link"><i className="ti ti-shopping-cart" />All orders</Link></div>} />
  );
  if (!c) return <>{hero()}<Empty icon="ti-users-off" title="No customers yet" text="Add a customer from the All Customers page." /></>;

  const id = c.id;
  const go = (nid: string) => { setSp({ id: nid }, { replace: true }); setTab("overview"); setTrendPick(""); };
  const step = (d: number) => { const i = db.customers.findIndex((x) => x.id === id); go(db.customers[(i + d + db.customers.length) % db.customers.length].id); };
  const done = (msg?: string, tone: Tone = "success") => { commit(); if (msg) toast(msg, tone); bump(); };

  const x: Insights = insightsOf(c), st = x.st;
  const counts: Record<string, number> = { orders: x.orders.length, payments: x.txns.length, addresses: c.addresses.length, wishlist: x.wish.length, reviews: x.fb.length, notes: c.notes.length };
  // a customer with no orders (or no payments / feedback yet) doesn't get a tab that would open on an empty card
  const hide: Record<string, boolean> = { orders: !counts.orders, payments: !counts.payments && !x.invoices.length && !x.refunds.length, reviews: !counts.reviews };
  const cur = hide[tab] ? "overview" : tab;
  const range: Range = trendPick || (["w8", "m6", "all"] as Range[]).find((r) => trendOf(c, x, r).total > 0) || "w8";

  /* ---- actions ---- */
  const offer = async () => {
    const c = customer(id);
    if (!c) return;
    const active = db.coupons.filter((k) => k.status === "active");
    if (!active.length) { toast("Create an active coupon first, then send it from here.", "warning"); return; }
    const v = await ask({
      title: "Send an offer", sub: c.name, icon: "ti-ticket", submit: "Send offer", submitIcon: "ti-send",
      fields: [
        { id: "code", label: "Coupon", type: "select", options: active.map((k) => [k.code, `${k.code} · ${k.type === "percent" ? k.value + "% off" : k.type === "flat" ? "₹" + k.value + " off" : "Free shipping"}`] as const), span: 2 },
        { id: "channel", label: "Send by", type: "select", options: ["Email", "SMS", "WhatsApp"] },
        { id: "msg", label: "Message", type: "textarea", rows: 3, placeholder: "Hi " + c.name.split(" ")[0] + ", here is something just for you…", span: 2 },
      ],
    }, { code: active[0].code, channel: c.marketing.email ? "Email" : "SMS" });
    if (!v) return;
    (c.offers = c.offers || []).unshift({ at: new Date().toISOString(), code: str(v.code), channel: str(v.channel) });
    c.notes.unshift({ at: new Date().toISOString(), by: "System", text: `Offer ${v.code} sent by ${v.channel}.` + (v.msg ? " “" + v.msg + "”" : "") });
    done(`Offer ${v.code} sent to ${c.name} by ${v.channel}`);
  };
  const edit = async () => {
    const c = customer(id);
    if (!c) return;
    const v = await ask({ title: "Edit profile", sub: c.name, icon: "ti-user", size: "lg", fields: profileFields }, { name: c.name, email: c.email, phone: c.phone, city: c.city, state: c.state, dob: c.dob, source: c.source, points: c.points, mEmail: c.marketing.email, mSms: c.marketing.sms });
    if (!v) return;
    Object.assign(c, { name: str(v.name), email: str(v.email), phone: str(v.phone), city: str(v.city), state: str(v.state), dob: str(v.dob), source: str(v.source), points: Number(v.points) || 0, marketing: { email: !!v.mEmail, sms: !!v.mSms } });
    done("Profile updated");
  };
  const block = async () => {
    const c = customer(id);
    if (!c) return;
    if (c.status === "active") {
      if (!(await confirmBox({ title: `Block ${c.name}?`, message: "They will not be able to place new orders until unblocked.", confirm: "Block customer", icon: "ti-ban", tone: "warning" }))) return;
      c.status = "blocked"; done(`${c.name} blocked`);
    } else { c.status = "active"; done(`${c.name} unblocked`); }
  };
  const groups = async () => {
    const c = customer(id);
    if (!c) return;
    const v = await ask({ title: "Customer groups", sub: c.name, icon: "ti-users-group", fields: db.groups.map((g) => ({ id: g.id, label: g.name, type: "switch" as const, hint: `${g.discount}% discount · ${g.rule}` })) }, Object.fromEntries(db.groups.map((g) => [g.id, c.groups.includes(g.id)])));
    if (!v) return;
    c.groups = db.groups.filter((g) => v[g.id]).map((g) => g.id); done("Groups updated");
  };
  const addAddr = async () => {
    const c = customer(id);
    if (!c) return;
    const v = await ask({ title: "Add address", sub: c.name, icon: "ti-map-pin", fields: addrFields }, { state: c.state, city: c.city, isDefault: !c.addresses.length });
    if (!v) return;
    if (v.isDefault) c.addresses.forEach((a) => { a.isDefault = false; });
    c.addresses.push({ id: uid("a"), label: str(v.label), line: str(v.line), city: str(v.city), state: str(v.state), pin: str(v.pin), isDefault: !!v.isDefault || !c.addresses.length }); done("Address added");
  };
  const makeDefault = (aid: string) => { const c = customer(id); if (!c) return; c.addresses.forEach((a) => { a.isDefault = a.id === aid; }); done("Default address changed"); };
  const removeAddr = async (aid: string) => {
    const c = customer(id);
    if (!c) return;
    if (!(await confirmBox({ title: "Remove this address?", message: "The customer can add it again later.", confirm: "Remove" }))) return;
    c.addresses = c.addresses.filter((a) => a.id !== aid);
    if (c.addresses.length && !c.addresses.some((a) => a.isDefault)) c.addresses[0].isDefault = true;
    done("Address removed");
  };
  const addNote = async () => {
    const c = customer(id);
    if (!c) return;
    const v = await ask({ title: "Add note", sub: c.name, icon: "ti-notes", size: "sm", fields: [{ id: "text", label: "Note", type: "textarea", required: true, placeholder: "Preferences, call outcomes, special instructions…", span: 2 }] });
    if (!v) return;
    c.notes.unshift({ at: new Date().toISOString(), by: "Admin", text: str(v.text) }); setTab("notes"); done("Note added");
  };
  const delNote = async (i: number) => {
    const c = customer(id);
    if (!c) return;
    if (!(await confirmBox({ title: "Delete this note?", message: "Internal notes can’t be recovered once deleted.", confirm: "Delete note" }))) return;
    c.notes.splice(i, 1); done("Note deleted");
  };
  const h: Handlers = { offer: () => void offer(), addNote: () => void addNote(), tab: setTab, range: setTrendPick, rangeNow: range };

  /* ---- header: cover, avatar, identity, tier, quick actions ---- */
  const t = x.tier, [tn, , tc, ti] = t.cur;
  const weekly = x.weeks.map((w) => w.total);
  const kpis: Kpi[] = [
    { label: "Orders", value: st.orders, icon: "ti-shopping-cart", tone: "gold", trend: weekly.map((v) => (v ? 1 : 0)).map((_, i, a) => a.slice(0, i + 1).reduce((s: number, n) => s + n, 0)), note: `${st.live} fulfilled or in progress` },
    { label: "Lifetime spend", text: money(st.spent), icon: "ti-coins", tone: "sage", trend: weekly, delta: x.tier.cur[0], deltaTone: "chip-gold", note: "Excludes cancelled and returned" },
    { label: "Avg. order value", text: money(st.aov), icon: "ti-receipt", tone: "sky", note: "Per accepted order", delta: x.savings ? `Saved ${money(x.savings)}` : "", deltaTone: "chip-sky" },
    { label: "Last order", text: st.last ? ago(st.last) : "Never", icon: "ti-clock", tone: "plum", note: st.last ? fmtDate(st.last) : "Joined " + ago(c.joinedAt), delta: x.churn[0] + " churn risk", deltaTone: x.churn[1] },
  ];

  const panel = (() => {
    switch (cur) {
      case "orders": return <Card icon="ti-receipt" title="All orders" cls={flush} aside={<Link to={`${all_routes.orders}?customer=${id}`} className={link}>Open in Orders</Link>}><OrderTable list={x.orders} /></Card>;
      case "activity": { const ev = eventsOf(c, x); return <Card icon="ti-timeline" title="Activity" aside={<span className="text-[11px] text-muted">{ev.length} events</span>}><Feed events={ev.slice(0, 40)} /></Card>; }
      case "payments": return <PaymentsPanel x={x} />;
      case "addresses": return <AddressesPanel c={c} onAdd={() => void addAddr()} onDefault={makeDefault} onRemove={(a) => void removeAddr(a)} />;
      case "wishlist": return <WishlistPanel x={x} />;
      case "reviews": return <Card icon="ti-message-star" title="Reviews & feedback">{x.fb.length ? <div className="grid gap-3 lg:grid-cols-2">{x.fb.map((f) => <FeedCard key={f.id} f={f} />)}</div> : <Empty icon="ti-message-off" title="No feedback yet" text="Reviews left by this customer will show up here." />}</Card>;
      case "notes": return <NotesPanel c={c} onAdd={() => void addNote()} onDelete={(i) => void delNote(i)} />;
      default: return <Overview c={c} x={x} h={h} />;
    }
  })();

  return (
    <>
      {hero(id)}
      <section className="oc rise rise-1 p-4 sm:p-5 no-print" aria-label="Choose a customer">
        <div className="flex flex-wrap items-center gap-3">
          <label className="fld-label !mb-0" htmlFor="cd-pick">Customer</label>
          <FldSelect id="cd-pick" className="fld fld-sm !w-auto min-w-[16rem] max-w-full" value={id} onChange={(e) => go(e.target.value)}>
            {db.customers.map((k) => <option key={k.id} value={k.id}>{k.name} · {k.id}</option>)}
          </FldSelect>
          <div className="flex items-center gap-1" role="group" aria-label="Browse customers">
            <button type="button" className="ibtn" id="cd-prev" aria-label="Previous customer" title="Previous customer" onClick={() => step(-1)}><i className="ti ti-chevron-left" /></button>
            <button type="button" className="ibtn" id="cd-next" aria-label="Next customer" title="Next customer" onClick={() => step(1)}><i className="ti ti-chevron-right" /></button>
          </div>
          <Link to={all_routes.customers} className="btn-soft ml-auto"><i className="ti ti-arrow-left" />All customers</Link>
        </div>
      </section>
      <div id="cd-root" className="space-y-5" aria-live="polite">
        <section id="cd-profile" className="cd-profile oc rise" aria-label="Customer profile">
          <div className="cd-cover" aria-hidden="true"><span className="cd-orb" /></div>
          <div className="cd-body">
            <div className="cd-id">
              <span className="cd-avatar"><Avatar c={c} size="100%" /><span className={`cd-dot ${c.status === "active" ? "" : "is-off"}`} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-2xl font-extrabold tracking-tight text-ink">{c.name}</h2><span className={`cd-tier is-${tc}`}><i className={`ti ${ti}`} />{tn} member</span><Chip kind="state" status={c.status} /></div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">{hasGroups(c) ? <GroupChips c={c} /> : <span className="text-xs text-muted">Not in any group</span>}{c.tags.map((g) => <span key={g} className="tag"><i className="ti ti-tag" />{g}</span>)}</div>
                <p className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                  <span className="inline-flex max-w-full items-center gap-1.5 break-all"><i className="ti ti-mail" />{c.email}<CopyBtn text={c.email} /></span>
                  <span className="inline-flex items-center gap-1.5"><i className="ti ti-phone" />{c.phone}<CopyBtn text={c.phone} /></span>
                  <span className="inline-flex items-center gap-1.5"><i className="ti ti-map-pin" />{c.city}, {c.state}</span>
                  <span className="inline-flex items-center gap-1.5"><i className="ti ti-calendar" />Customer since {fmtDate(c.joinedAt)}</span>
                </p>
              </div>
              <div className="no-print flex flex-wrap items-center gap-2 lg:self-start">
                <a href={`mailto:${c.email}`} className="cd-act" aria-label={`Email ${c.name}`}><i className="ti ti-mail" />Email</a>
                <a href={`tel:${c.phone.replace(/\s/g, "")}`} className="cd-act" aria-label={`Call ${c.name}`}><i className="ti ti-phone-call" />Call</a>
                <Link to={`${all_routes.orders}?new=1&customer=${id}`} className="cd-act"><i className="ti ti-shopping-cart-plus" />New order</Link>
                <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2 font-bold shadow-lg shadow-primary/25" onClick={() => void offer()}><i className="ti ti-ticket" />Send offer</button>
              </div>
            </div>
            <div className="cd-strip">
              <div className="cd-tierbar">
                <div className="flex items-center justify-between gap-3 text-xs"><span className="font-bold text-ink">{t.next ? `${money(t.left)} to ${t.next[0]}` : "Top tier reached"}</span><span className="text-muted">{num(c.points)} points · worth {money(c.points / 4)}</span></div>
                <div className="cd-meter" role="img" aria-label={`${t.pct}% of the way to the next tier`}><span style={{ width: `${t.pct}%` }} /></div>
                <div className="flex justify-between text-[10px] font-semibold uppercase tracking-wider text-muted">{TIERS.map((r) => <span key={r[0]} className={r[0] === tn ? "text-primary" : ""}>{r[0]}</span>)}</div>
              </div>
              <div className="cd-tools no-print">
                <button type="button" className="btn-soft" onClick={() => void edit()}><i className="ti ti-pencil" />Edit profile</button>
                <button type="button" className="btn-soft" onClick={() => void groups()}><i className="ti ti-users-group" />Groups</button>
                <button type="button" className={c.status === "active" ? "btn-soft !text-danger" : "btn-soft"} onClick={() => void block()}><i className={`ti ${c.status === "active" ? "ti-ban" : "ti-circle-check"}`} />{c.status === "active" ? "Block" : "Unblock"}</button>
              </div>
            </div>
          </div>
        </section>
        <KpiCards items={kpis} />
        <div id="cd-tabs" className="tabs" role="tablist" aria-label="Customer sections">
          {TABS.map(([k, label]) => (
            <button key={k} type="button" role="tab" hidden={!!hide[k]} className={cur === k ? "is-active" : ""} aria-selected={cur === k} onClick={() => setTab(k)}>
              {label}{k in counts && <b>{counts[k]}</b>}
            </button>
          ))}
        </div>
        <div id="cd-panel" role="tabpanel" className="space-y-5">{panel}</div>
      </div>
      {formNode}
    </>
  );
}
