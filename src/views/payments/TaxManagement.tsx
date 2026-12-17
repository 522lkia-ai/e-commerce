"use no memo";
import { Chip, DefList, ListPage, Section, lastDays } from "@/components/shop";
import Switch from "@/components/ui/Switch";
import { STORE, customer, db, type TaxRate } from "@/core/data/shop";
import { notify } from "@/core/ui/feedback";
import { moneyShort } from "@/utils/format";
import { recent, sum } from "./shared/helpers";

/** Orders that count for GST, and a CGST/SGST/IGST split by customer state. */
function taxCollected() {
  const live = db.orders.filter((o) => ["processing", "shipped", "delivered"].includes(o.status));
  const split = (os: typeof live) => {
    let cgst = 0, sgst = 0, igst = 0;
    os.forEach((o) => { const c = customer(o.customerId); if (!c || c.state === STORE.state) { cgst += o.tax / 2; sgst += o.tax / 2; } else igst += o.tax; });
    return { cgst, sgst, igst };
  };
  return { live, split };
}

/** Tax Management (/tax-management): GST slabs with active switch, add/edit/delete and collected-tax KPIs. */
export default function TaxManagement() {
  return (
    <ListPage<TaxRate>
      group="payments" current="taxManagement" title="Tax Management" groupTo="transactions" icon="ti-percentage"
      description="Maintain your GST slabs, see how much tax you have collected and stay ahead of filing dates."
      pageKey="tax" noun="tax rate" searchPlaceholder="Search tax rates, HSN or categories…"
      rows={() => db.taxRates}
      search={(t) => [t.name, t.rate, t.hsn, t.applies].join(" ")}
      kpis={() => {
        const { live, split } = taxCollected(), m = live.filter((o) => recent(o.createdAt)), s = split(m);
        return [
          { label: "GST collected · 30d", text: moneyShort(sum(m, (o) => o.tax)), icon: "ti-percentage", tone: "gold", delta: m.length + " orders", deltaTone: "chip-sky", trend: lastDays(8, live, (o) => o.createdAt, (o) => o.tax), note: "Included in order totals" },
          { label: "CGST", text: moneyShort(s.cgst), icon: "ti-building-bank", tone: "sage", note: "Central, intra-state sales" },
          { label: "SGST", text: moneyShort(s.sgst), icon: "ti-map-pin", tone: "sky", note: STORE.state + " state share" },
          { label: "IGST", text: moneyShort(s.igst), icon: "ti-route", tone: "plum", note: "Inter-state sales" },
        ];
      }}
      tabs={[["active", "Active", (t) => t.status === "active"], ["inactive", "Inactive", (t) => t.status !== "active"]]}
      sorts={{
        rate: ["Rate: low to high", (a, b) => a.rate - b.rate],
        "rate-desc": ["Rate: high to low", (a, b) => b.rate - a.rate],
        name: ["Name A–Z", (a, b) => a.name.localeCompare(b.name)],
      }}
      columns={[
        { h: "Tax rate", render: (t, api) => (<><button type="button" onClick={() => api.openDrawer(t.id)} className="text-[13px] font-bold text-ink hover:text-primary">{t.name}</button>{t.isDefault ? <> <span className="chip chip-gold">Default</span></> : null}<p className="text-[11px] text-muted">{t.type}</p></>) },
        { h: "Rate", cls: "num", render: (t) => <b className="text-base">{t.rate}%</b> },
        { h: "HSN / examples", render: (t) => <span className="block max-w-[14rem] truncate text-xs">{t.hsn}</span> },
        { h: "Applies to", render: (t) => <span className="block max-w-[16rem] truncate text-xs text-muted">{t.applies}</span> },
        { h: "Pricing", render: (t) => (t.inclusive ? <span className="chip chip-sky">Tax inclusive</span> : <span className="chip chip-muted">Tax extra</span>) },
        {
          h: "Active",
          render: (t, api) => (
            <Switch
              checked={t.status === "active"} label={t.name + " active"}
              onChange={(on) => {
                if (!on && t.isDefault) { notify.warn("The default rate must stay active. Make another rate the default first."); api.refresh(); return; }
                t.status = on ? "active" : "inactive";
                api.done(`${t.name} ${on ? "activated" : "deactivated"}`, on ? "success" : "info");
              }}
            />
          ),
        },
      ]}
      form={{
        title: (t) => (t ? "Edit " + t.name : "Add tax rate"), sub: (t) => (t ? "Changes apply to new orders only." : "Create a GST slab for a group of products."), icon: "ti-percentage", add: "Add tax rate",
        fields: [
          { id: "name", label: "Name", required: true, maxlength: 30, placeholder: "GST 18%" }, { id: "rate", label: "Rate", type: "number", suffix: "%", min: 0, max: 100, required: true },
          { id: "hsn", label: "HSN / SAC examples", required: true, span: 2, maxlength: 80 }, { id: "applies", label: "Applies to", type: "textarea", rows: 2, max: 140 },
          { id: "inclusive", label: "Prices include this tax", type: "switch", hint: "Off adds the tax on top of the listed price." }, { id: "isDefault", label: "Default rate", type: "switch", hint: "Used for products without a tax class." },
        ],
        defaults: () => ({ inclusive: true, isDefault: false }),
        toValues: (t) => ({ name: t.name, rate: t.rate, hsn: t.hsn, applies: t.applies, inclusive: t.inclusive, isDefault: t.isDefault }),
        validate: (v, t) => (db.taxRates.some((x) => x !== t && x.rate === v.rate && x.type === "GST") ? { rate: "A GST rate of " + v.rate + "% already exists." } : {}),
        save: (v, t) => {
          const data = { name: String(v.name), rate: Number(v.rate), hsn: String(v.hsn), applies: String(v.applies ?? ""), inclusive: !!v.inclusive, isDefault: !!v.isDefault };
          if (data.isDefault) db.taxRates.forEach((x) => { x.isDefault = false; });
          if (t) {
            Object.assign(t, data);
            if (!db.taxRates.some((x) => x.isDefault)) t.isDefault = true;
            return t.name + " updated";
          }
          db.taxRates.push({ id: "gst-" + data.rate + "-" + Date.now().toString(36), type: "GST", status: "active", createdAt: new Date().toISOString(), ...data });
          return data.name + " added";
        },
      }}
      del={{
        title: (t) => `Delete ${t.name}?`, message: () => "Products using this rate fall back to the default rate.", confirm: "Delete rate",
        block: (t) => (t.isDefault ? "This is the default rate. Make another rate the default before deleting it." : ""),
        run: (t) => { db.taxRates = db.taxRates.filter((x) => x !== t); return t.name + " deleted"; },
      }}
      detail={(t) => ({
        thumb: <span className="oc-ico tone-gold"><i className="ti ti-percentage" /></span>, title: t.name, sub: t.type + (t.isDefault ? " · Default rate" : ""),
        body: (
          <>
            <div className="text-center"><p className="text-4xl font-extrabold text-ink">{t.rate}%</p><div className="mt-2"><Chip kind="state" status={t.status} /></div></div>
            <Section title="Details">
              <DefList rows={[["Type", t.type], ["Pricing", t.inclusive ? "Tax inclusive" : "Tax extra"], ["HSN / examples", t.hsn], ["Applies to", t.applies || "—"], ["Split (same state)", `CGST ${t.rate / 2}% + SGST ${t.rate / 2}%`], ["Split (other state)", `IGST ${t.rate}%`]]} />
            </Section>
          </>
        ),
      })}
      csv={{ file: "tax-rates.csv", head: ["Name", "Rate %", "Type", "HSN", "Applies to", "Inclusive", "Default", "Status"], row: (t) => [t.name, t.rate, t.type, t.hsn, t.applies, t.inclusive ? "yes" : "no", t.isDefault ? "yes" : "no", t.status] }}
      empty={{ icon: "ti-percentage", title: "No tax rates", text: "Add a GST slab to start taxing products." }}
    />
  );
}
