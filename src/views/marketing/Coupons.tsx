"use no memo";
import { Chip, ListPage, fromInputDate, toInputDate, type FormField } from "@/components/shop";
import Switch from "@/components/ui/Switch";
import { db, type Coupon } from "@/core/data/shop";
import { fmtDate, money, moneyShort, num, pct } from "@/utils/format";
import { BRAND_OPTS, CAT_OPTS, DAYMS, N, S, brandName, by, catName, endsIn, newId, syncWindow, trail } from "./shared/helpers";
import { CopyBtn, DateRange, TrackBar } from "./shared/parts";

const couponValue = (c: Coupon) => (c.type === "percent" ? `${c.value}% off${c.maxDiscount ? ` · max ${money(c.maxDiscount)}` : ""}` : c.type === "flat" ? `${money(c.value)} off` : "Free shipping");
const couponBig = (c: Coupon) => (c.type === "percent" ? `${c.value}% OFF` : c.type === "flat" ? `${money(c.value)} OFF` : "FREE SHIP");
const couponScope = (c: Coupon) => (c.appliesTo === "category" ? catName(c.target) : c.appliesTo === "brand" ? brandName(c.target) : "Entire store");
const couponGiven = (c: Coupon) => (c.type === "percent" ? c.used * Math.min(c.maxDiscount || 9e9, (2400 * c.value) / 100) : c.type === "flat" ? c.used * c.value : c.used * 60);
const couponTone = (c: Coupon) => (c.type === "percent" ? "gold" : c.type === "flat" ? "sky" : "sage");
const rows = () => syncWindow(db.coupons, "expired");

function Usage({ c, full }: { c: Coupon; full?: boolean }) {
  return (
    <div className={full ? "w-full" : "w-32"}>
      <div className="flex justify-between text-[11px]"><b className="tabular-nums text-ink">{num(c.used)}</b><span className="text-muted">{c.limit ? "of " + num(c.limit) : "unlimited"}</span></div>
      <TrackBar p={c.limit ? pct(c.used, c.limit) : Math.min(100, c.used / 4)} />
    </div>
  );
}

const fields = (): FormField[] => [
  { id: "code", label: "Coupon code", required: true, upper: true, maxlength: 20, placeholder: "SAVE10", validate: (v) => (/^[A-Za-z0-9_-]{3,20}$/.test(S(v)) ? "" : "Use 3–20 letters, numbers or dashes.") },
  { id: "type", label: "Discount type", type: "select", options: [["percent", "Percentage off"], ["flat", "Flat amount off"], ["freeship", "Free shipping"]] },
  { id: "desc", label: "Description", span: 2, placeholder: "What is this offer for?" },
  { id: "value", label: "Value", type: "number", min: 1, required: true, show: (v) => v.type !== "freeship", hint: "Percent or rupees, depending on the type." },
  { id: "maxDiscount", label: "Maximum discount", type: "number", min: 0, prefix: "₹", show: (v) => v.type === "percent", hint: "0 means no cap." },
  { id: "minOrder", label: "Minimum order value", type: "number", min: 0, prefix: "₹" },
  { id: "limit", label: "Total usage limit", type: "number", min: 0, hint: "0 means unlimited." },
  { id: "perCustomer", label: "Uses per customer", type: "number", min: 1 },
  { id: "startsAt", label: "Starts", type: "date", required: true },
  { id: "endsAt", label: "Ends", type: "date", required: true },
  { id: "appliesTo", label: "Applies to", type: "select", options: [["all", "Entire store"], ["category", "A category"], ["brand", "A brand"]] },
  { id: "targetCat", label: "Category", type: "select", options: CAT_OPTS, show: (v) => v.appliesTo === "category" },
  { id: "targetBrand", label: "Brand", type: "select", options: BRAND_OPTS, show: (v) => v.appliesTo === "brand" },
  { id: "active", label: "Active", type: "switch", hint: "Turn off to keep the coupon but stop it working." },
];

/** Coupons (/coupons): code list with table/card views, active switch, duplicate, bulk pause/activate/delete. */
export default function Coupons() {
  const toggle = (c: Coupon, on: boolean, done: (m: string, t: "success" | "info") => void) => {
    c.status = on ? "active" : "paused";
    done(`${c.code} ${on ? "activated" : "paused"}`, on ? "success" : "info");
  };
  return (
    <ListPage<Coupon>
      group="marketing" current="coupons" title="Discount Coupons" crumb="Coupons" groupTo="coupons" icon="ti-ticket"
      description="Create codes that reward customers. Set the value, limits and validity, pause a code in one click and see which ones actually drive orders."
      pageKey="coupons" noun="coupon" addLabel="New coupon" rows={rows} searchPlaceholder="Search code or description…" minWidth="56rem"
      cardGrid="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      empty={{ icon: "ti-ticket-off", title: "No coupons found", text: "Create a coupon code to reward your customers." }}
      kpis={(all) => {
        const act = all.filter((c) => c.status === "active"), red = all.reduce((s, c) => s + c.used, 0), best = [...all].sort((a, b) => b.used - a.used)[0];
        return [
          { label: "Active coupons", value: act.length, icon: "ti-ticket", tone: "gold", delta: `${all.filter((c) => c.status === "scheduled").length} scheduled`, deltaTone: "chip-sky", trend: trail(act.length), note: `${all.length} coupons in total` },
          { label: "Redemptions", value: red, icon: "ti-receipt-2", tone: "sage", delta: "All time", deltaTone: "chip-sky", trend: trail(red), note: "Orders that used a code" },
          { label: "Discount given", text: moneyShort(all.reduce((s, c) => s + couponGiven(c), 0)), icon: "ti-discount-2", tone: "clay", trend: trail(40), note: "Estimated from redemptions" },
          { label: "Best performer", text: best ? best.code : "—", icon: "ti-trophy", tone: "plum", delta: best ? `${num(best.used)} uses` : "", deltaTone: "chip-gold", note: best ? couponValue(best) : "" },
        ];
      }}
      tabs={[["active", "Active", (r) => r.status === "active"], ["scheduled", "Scheduled", (r) => r.status === "scheduled"], ["paused", "Paused", (r) => r.status === "paused"], ["expired", "Expired", (r) => r.status === "expired"]]}
      filters={[{ id: "type", label: "Type", all: "All types", options: [["percent", "Percentage"], ["flat", "Flat amount"], ["freeship", "Free shipping"]], test: (r, v) => r.type === v }]}
      sorts={{ new: ["Newest first", by((r) => r.createdAt)], used: ["Most redeemed", by((r) => r.used)], ending: ["Ending soon", by((r) => r.endsAt, 1)], code: ["Code A–Z", by((r) => r.code, 1)] }}
      search={(r) => `${r.code} ${r.desc} ${couponScope(r)}`}
      columns={[
        { h: "Code", render: (c) => <><div className="flex items-center gap-1.5"><span className="code-pill">{c.code}</span><CopyBtn text={c.code} /></div><p className="mt-1 max-w-[14rem] truncate text-[11px] text-muted">{c.desc}</p></> },
        { h: "Offer", render: (c) => <><b className="text-[13px]">{couponValue(c)}</b>{c.minOrder ? <p className="text-[11px] text-muted">Min. {money(c.minOrder)}</p> : null}</> },
        { h: "Applies to", render: (c) => <span className="text-xs">{couponScope(c)}</span> },
        { h: "Validity", render: (c) => <><DateRange a={c.startsAt} b={c.endsAt} /><p className="text-[11px] text-muted">{endsIn(c.endsAt)}</p></> },
        { h: "Usage", render: (c) => <Usage c={c} /> },
        { h: "Status", render: (c) => <Chip kind="state" status={c.status} /> },
        { h: "Active", render: (c, api) => <Switch checked={c.status === "active" || c.status === "scheduled"} disabled={c.status === "expired"} label={c.code + " active"} onChange={(on) => toggle(c, on, api.done)} /> },
      ]}
      card={(c, actions, api) => (
        <article className={`coupon-card tone-${couponTone(c)} ${c.status === "expired" ? "opacity-70" : ""}`} data-id={c.id}>
          <div className="cc-top">
            <i className={`ti ${c.type === "freeship" ? "ti-truck-delivery" : "ti-ticket"} text-3xl`} />
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider opacity-80">{c.type === "percent" ? "Percentage" : c.type === "flat" ? "Flat amount" : "Free shipping"}</p>
              <p className="text-xl font-extrabold leading-tight">{couponBig(c)}</p>
            </div>
          </div>
          <div className="cc-cut" />
          <div className="flex flex-1 flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-1.5"><span className="code-pill">{c.code}</span><CopyBtn text={c.code} /></div><Chip kind="state" status={c.status} /></div>
            <p className="line-clamp-2 min-h-[2rem] text-xs text-muted">{c.desc}</p>
            <dl className="grid grid-cols-2 gap-2 text-[11px]">
              <div><dt className="text-muted">Applies to</dt><dd className="truncate font-semibold text-ink">{couponScope(c)}</dd></div>
              <div><dt className="text-muted">Min. order</dt><dd className="font-semibold text-ink">{c.minOrder ? money(c.minOrder) : "None"}</dd></div>
              <div className="col-span-2"><dt className="text-muted">Valid</dt><dd className="font-semibold text-ink">{fmtDate(c.startsAt)} – {fmtDate(c.endsAt)} · {endsIn(c.endsAt)}</dd></div>
            </dl>
            <Usage c={c} full />
            <div className="mt-auto flex items-center gap-2 border-t border-line pt-3">
              <Switch checked={c.status === "active" || c.status === "scheduled"} disabled={c.status === "expired"} label={c.code + " active"} onChange={(on) => toggle(c, on, api.done)} />
              <span className="text-[11px] text-muted">{c.status === "paused" ? "Paused" : "Live"}</span>
              <div className="ml-auto">{actions}</div>
            </div>
          </div>
        </article>
      )}
      actions={[{ id: "dup", icon: "ti-copy", label: "Duplicate", run: (c, api) => { db.coupons.unshift({ ...c, id: newId("cp"), code: c.code + "2", used: 0, status: "paused", createdAt: new Date().toISOString() }); api.done(`Duplicated as ${c.code}2 (paused)`); } }]}
      form={{
        title: (c) => (c ? `Edit ${c.code}` : "New coupon"), sub: () => "Customers enter the code at checkout.", icon: "ti-ticket", size: "lg", add: "Create coupon",
        defaults: () => ({ type: "percent", value: 10, maxDiscount: 500, perCustomer: 1, limit: 0, minOrder: 0, appliesTo: "all", startsAt: toInputDate(new Date().toISOString()), endsAt: toInputDate(new Date(Date.now() + 30 * DAYMS).toISOString()), active: true }),
        toValues: (c) => ({ code: c.code, desc: c.desc, type: c.type, value: c.value, minOrder: c.minOrder, maxDiscount: c.maxDiscount, limit: c.limit, perCustomer: c.perCustomer, startsAt: toInputDate(c.startsAt), endsAt: toInputDate(c.endsAt), appliesTo: c.appliesTo, targetCat: c.appliesTo === "category" ? c.target : "", targetBrand: c.appliesTo === "brand" ? c.target : "", active: c.status !== "paused" }),
        fields,
        validate: (v, c) => {
          const e: Record<string, string> = {};
          if (db.coupons.some((x) => x.id !== c?.id && x.code.toUpperCase() === S(v.code).toUpperCase())) e.code = "This code already exists.";
          if (v.type === "percent" && N(v.value) > 100) e.value = "A percentage cannot be more than 100.";
          if (v.startsAt && v.endsAt && S(v.endsAt) < S(v.startsAt)) e.endsAt = "The end date must be after the start date.";
          return e;
        },
        save: (v, c) => {
          const type = S(v.type) as Coupon["type"], appliesTo = S(v.appliesTo) as Coupon["appliesTo"];
          const data = {
            code: S(v.code).toUpperCase(), desc: S(v.desc), type, value: type === "freeship" ? 0 : N(v.value), minOrder: N(v.minOrder), maxDiscount: type === "percent" ? N(v.maxDiscount) : 0,
            limit: N(v.limit), perCustomer: N(v.perCustomer) || 1, startsAt: fromInputDate(S(v.startsAt)), endsAt: fromInputDate(S(v.endsAt), true), appliesTo,
            target: appliesTo === "category" ? S(v.targetCat) : appliesTo === "brand" ? S(v.targetBrand) : "", status: (v.active ? "active" : "paused") as Coupon["status"],
          };
          if (c) { Object.assign(c, data); return `${data.code} updated`; }
          db.coupons.unshift({ id: newId("cp"), used: 0, groups: [], createdAt: new Date().toISOString(), ...data });
          return `Coupon ${data.code} created`;
        },
      }}
      del={{ title: (c) => `Delete ${c.code}?`, message: (c) => (c.used ? `It has been used ${c.used} times. Past orders keep their discount.` : "This can’t be undone."), confirm: "Delete coupon", run: (c) => { db.coupons = db.coupons.filter((x) => x.id !== c.id); return `${c.code} deleted`; } }}
      bulk={[
        { id: "pause", label: "Pause", icon: "ti-player-pause", run: (rs) => { rs.forEach((r) => { if (r.status !== "expired") r.status = "paused"; }); return "Coupons paused"; } },
        { id: "activate", label: "Activate", icon: "ti-player-play", run: (rs) => { rs.forEach((r) => { if (r.status === "paused") r.status = "active"; }); return "Coupons activated"; } },
        { id: "delete", label: "Delete", icon: "ti-trash", danger: true, confirm: (rs) => ({ title: `Delete ${rs.length} coupons?`, message: "This can’t be undone.", confirm: "Delete" }), run: (rs) => { const ids = new Set(rs.map((r) => r.id)); db.coupons = db.coupons.filter((x) => !ids.has(x.id)); return "Coupons deleted"; } },
      ]}
      csv={{ file: "coupons.csv", head: ["Code", "Type", "Value", "Min order", "Max discount", "Limit", "Used", "Starts", "Ends", "Status"], row: (c) => [c.code, c.type, c.value, c.minOrder, c.maxDiscount, c.limit, c.used, c.startsAt.slice(0, 10), c.endsAt.slice(0, 10), c.status] }}
    />
  );
}
