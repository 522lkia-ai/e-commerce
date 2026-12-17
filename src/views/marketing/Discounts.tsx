"use no memo";
import { Chip, ListPage, fromInputDate, toInputDate, type FormField } from "@/components/shop";
import Switch from "@/components/ui/Switch";
import { db, type Discount } from "@/core/data/shop";
import { money, num } from "@/utils/format";
import { BRAND_OPTS, CAT_OPTS, DAYMS, N, PROD_OPTS, S, brandName, by, catName, dupName, endsIn, newId, prodOf, syncWindow, trail } from "./shared/helpers";
import { DateRange } from "./shared/parts";

const discOffer = (d: Discount) => (d.type === "percent" ? `${d.value}% off` : d.type === "flat" ? `${money(d.value)} off` : "Buy 1, get 1 free");
const discTarget = (d: Discount) => (d.scope === "cart" ? "Entire cart" : d.scope === "category" ? catName(d.target) : d.scope === "brand" ? brandName(d.target) : prodOf(d.target)?.name || "—");
const rows = () => syncWindow(db.discounts, "ended");

const fields = (): FormField[] => [
  { id: "name", label: "Discount name", span: 2, required: true, maxlength: 60, placeholder: "e.g. Audio week · 10% off" },
  { id: "type", label: "Type", type: "select", options: [["percent", "Percentage off"], ["flat", "Flat amount off"], ["bogo", "Buy 1 get 1 free"]] },
  { id: "value", label: "Value", type: "number", min: 1, required: true, show: (v) => v.type !== "bogo" },
  { id: "scope", label: "Applies to", type: "select", options: [["cart", "The whole cart"], ["category", "A category"], ["brand", "A brand"], ["product", "A product"]] },
  { id: "tCat", label: "Category", type: "select", options: CAT_OPTS, show: (v) => v.scope === "category" },
  { id: "tBrand", label: "Brand", type: "select", options: BRAND_OPTS, show: (v) => v.scope === "brand" },
  { id: "tProd", label: "Product", type: "select", options: PROD_OPTS, show: (v) => v.scope === "product" },
  { id: "startsAt", label: "Starts", type: "date", required: true },
  { id: "endsAt", label: "Ends", type: "date", required: true },
  { id: "priority", label: "Priority", type: "number", min: 1, hint: "1 is checked first." },
  { id: "stackable", label: "Stackable", type: "switch", hint: "Allow this to combine with other offers." },
  { id: "active", label: "Active", type: "switch" },
];

/** Discounts (/discounts): automatic checkout discounts with priority, stacking and an on/off switch. */
export default function Discounts() {
  return (
    <ListPage<Discount>
      group="marketing" current="discounts" title="Automatic Discounts" crumb="Discounts" groupTo="coupons" icon="ti-discount-2"
      description="Offers that apply at checkout on their own, no code needed. Target a category, brand, product or the whole cart and choose whether they stack."
      pageKey="discounts" noun="discount" addLabel="New discount" rows={rows} searchPlaceholder="Search discounts…" minWidth="56rem"
      empty={{ icon: "ti-discount-off", title: "No discounts found", text: "Automatic discounts apply at checkout without a code." }}
      kpis={(all) => [
        { label: "Active discounts", value: all.filter((d) => d.status === "active").length, icon: "ti-discount-2", tone: "gold", trend: trail(5), note: "Applied automatically at checkout" },
        { label: "Scheduled", value: all.filter((d) => d.status === "scheduled").length, icon: "ti-calendar-event", tone: "sky", note: "Starting soon" },
        { label: "Times applied", value: all.reduce((s, d) => s + d.usage, 0), icon: "ti-receipt-2", tone: "sage", trend: trail(900), note: "Across all discounts" },
        { label: "Stackable", value: all.filter((d) => d.stackable).length, icon: "ti-stack-2", tone: "plum", note: "Can combine with other offers" },
      ]}
      tabs={[["active", "Active", (r) => r.status === "active"], ["scheduled", "Scheduled", (r) => r.status === "scheduled"], ["paused", "Paused", (r) => r.status === "paused"], ["ended", "Ended", (r) => r.status === "ended"]]}
      filters={[{ id: "scope", label: "Scope", all: "All scopes", options: [["cart", "Whole cart"], ["category", "Category"], ["brand", "Brand"], ["product", "Product"]], test: (r, v) => r.scope === v }]}
      sorts={{ priority: ["Priority", by((r) => r.priority, 1)], used: ["Most applied", by((r) => r.usage)], ending: ["Ending soon", by((r) => r.endsAt, 1)], name: ["Name A–Z", by((r) => r.name, 1)] }}
      search={(r) => `${r.name} ${discTarget(r)}`}
      columns={[
        { h: "Discount", render: (d) => <><p className="max-w-[16rem] truncate text-[13px] font-bold text-ink">{d.name}</p><p className="text-[11px] text-muted">Priority {d.priority}</p></> },
        { h: "Offer", render: (d) => <b className="text-[13px]">{discOffer(d)}</b> },
        { h: "Applies to", render: (d) => <><span className="text-[11px] font-bold uppercase tracking-wide text-muted">{d.scope}</span><p className="max-w-[12rem] truncate text-xs">{discTarget(d)}</p></> },
        { h: "Schedule", render: (d) => <><DateRange a={d.startsAt} b={d.endsAt} /><p className="text-[11px] text-muted">{endsIn(d.endsAt)}</p></> },
        { h: "Stacking", render: (d) => (d.stackable ? <span className="chip chip-sky">Stackable</span> : <span className="chip chip-muted">Exclusive</span>) },
        { h: "Applied", cls: "num", render: (d) => num(d.usage) },
        { h: "Status", render: (d) => <Chip kind="state" status={d.status} /> },
        {
          h: "On", render: (d, api) => (
            <Switch checked={d.status === "active" || d.status === "scheduled"} disabled={d.status === "ended"} label={d.name + " active"}
              onChange={(on) => { d.status = on ? "active" : "paused"; api.done(`“${d.name}” ${on ? "activated" : "paused"}`, on ? "success" : "info"); }} />
          ),
        },
      ]}
      actions={[{ id: "dup", icon: "ti-copy", label: "Duplicate", run: (d, api) => { db.discounts.unshift({ ...d, id: newId("ds"), name: dupName(d.name), usage: 0, status: "paused", createdAt: new Date().toISOString() }); api.done("Discount duplicated (paused)"); } }]}
      form={{
        title: (d) => (d ? "Edit discount" : "New automatic discount"), sub: () => "Applied at checkout when the cart qualifies.", icon: "ti-discount-2", size: "lg", add: "Create discount",
        defaults: () => ({ type: "percent", value: 10, scope: "cart", priority: 1, stackable: false, active: true, startsAt: toInputDate(new Date().toISOString()), endsAt: toInputDate(new Date(Date.now() + 14 * DAYMS).toISOString()) }),
        toValues: (d) => ({ name: d.name, type: d.type, value: d.value, scope: d.scope, tCat: d.scope === "category" ? d.target : "", tBrand: d.scope === "brand" ? d.target : "", tProd: d.scope === "product" ? d.target : "", startsAt: toInputDate(d.startsAt), endsAt: toInputDate(d.endsAt), priority: d.priority, stackable: d.stackable, active: d.status !== "paused" }),
        fields,
        validate: (v) => {
          const e: Record<string, string> = {};
          if (v.type === "percent" && N(v.value) > 100) e.value = "A percentage cannot be more than 100.";
          if (v.startsAt && v.endsAt && S(v.endsAt) < S(v.startsAt)) e.endsAt = "The end date must be after the start date.";
          return e;
        },
        save: (v, d) => {
          const type = S(v.type) as Discount["type"], scope = S(v.scope) as Discount["scope"];
          const data = {
            name: S(v.name), type, value: type === "bogo" ? 1 : N(v.value), scope,
            target: scope === "category" ? S(v.tCat) : scope === "brand" ? S(v.tBrand) : scope === "product" ? S(v.tProd) : "",
            startsAt: fromInputDate(S(v.startsAt)), endsAt: fromInputDate(S(v.endsAt), true), priority: N(v.priority) || 1, stackable: !!v.stackable, status: (v.active ? "active" : "paused") as Discount["status"],
          };
          if (d) { Object.assign(d, data); return `“${data.name}” updated`; }
          db.discounts.unshift({ id: newId("ds"), usage: 0, createdAt: new Date().toISOString(), ...data });
          return `“${data.name}” created`;
        },
      }}
      del={{ title: (d) => `Delete “${d.name}”?`, confirm: "Delete discount", run: (d) => { db.discounts = db.discounts.filter((x) => x.id !== d.id); return "Discount deleted"; } }}
      csv={{ file: "discounts.csv", head: ["Name", "Type", "Value", "Scope", "Target", "Starts", "Ends", "Stackable", "Applied", "Status"], row: (d) => [d.name, d.type, d.value, d.scope, discTarget(d), d.startsAt.slice(0, 10), d.endsAt.slice(0, 10), d.stackable ? "yes" : "no", d.usage, d.status] }}
    />
  );
}
