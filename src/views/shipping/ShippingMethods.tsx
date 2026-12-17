"use no memo";
import { Chip, ListPage, Metric, Tag, type FormField } from "@/components/shop";
import Switch from "@/components/ui/Switch";
import { db, shipMethod, type ShipMethod } from "@/core/data/shop";
import { money, num, pct, plural } from "@/utils/format";
import { countBy, etaText, nm, onoff, statusOpts, str, uniqId } from "./shared/helpers";

type Row = ShipMethod & { orders: number; zones: number };

const ICONS = ["ti-truck", "ti-rocket", "ti-bolt", "ti-building-store", "ti-leaf", "ti-plane", "ti-motorbike", "ti-package"].map((i) => [i, i.replace("ti-", "")] as const);
const free = (m: Row) => (m.freeOver ? money(m.freeOver) : "—");

const fields: FormField[] = [
  { id: "name", label: "Name", required: true, maxlength: 32, placeholder: "e.g. Priority Delivery" },
  { id: "icon", label: "Icon", type: "select", options: [...ICONS] },
  { id: "desc", label: "Description", type: "textarea", rows: 2, max: 140 },
  { id: "etaMin", label: "Fastest delivery (days)", type: "number", min: 0, max: 30, required: true },
  { id: "etaMax", label: "Slowest delivery (days)", type: "number", min: 0, max: 30, required: true, validate: (v, vals) => (vals.etaMin != null && Number(v) < Number(vals.etaMin) ? "Must be at least the fastest time." : "") },
  { id: "base", label: "Base rate", type: "number", min: 0, prefix: "₹", required: true },
  { id: "perKg", label: "Per extra kg", type: "number", min: 0, prefix: "₹", required: true },
  { id: "freeOver", label: "Free shipping over", type: "number", min: 0, prefix: "₹", hint: "Enter 0 for no free shipping." },
  { id: "status", label: "Status", type: "select", options: statusOpts },
  { id: "cod", label: "Cash on delivery", type: "switch", hint: "Allow COD orders to use this method." },
];

/** Shipping Methods (/shipping-methods): delivery options offered at checkout, as a table or cards. */
export default function ShippingMethods() {
  return (
    <div className="space-y-5">
      <ListPage<Row>
        group="shipping" current="shippingMethods" title="Shipping Methods" groupTo="shippingMethods" icon="ti-truck"
        description="The delivery options customers see at checkout. Set speeds and rates, offer free shipping above a cart value and pause a method without deleting it."
        pageKey="ship-methods" noun="method" searchPlaceholder="Search shipping methods…"
        rows={() => db.shipMethods.map((m) => ({ ...m, orders: countBy((o) => o.ship.method === m.id), zones: db.zones.filter((z) => z.methods.includes(m.id)).length }))}
        search={(r) => r.name + " " + r.desc}
        sorts={{
          name: ["Name A–Z", (a, b) => a.name.localeCompare(b.name)],
          orders: ["Most orders", (a, b) => b.orders - a.orders],
          rate: ["Lowest base rate", (a, b) => a.base - b.base],
          speed: ["Fastest", (a, b) => a.etaMax - b.etaMax],
        }}
        tabs={[["active", "Active", (r) => r.status === "active"], ["inactive", "Inactive", (r) => r.status !== "active"]]}
        filters={[{ id: "cod", label: "COD", all: "COD: any", options: [["yes", "COD available"], ["no", "No COD"]], test: (r, v) => (v === "yes") === !!r.cod }]}
        empty={{ icon: "ti-truck-off", title: "No shipping methods", text: "Add a delivery option for checkout." }}
        kpis={(all) => {
          const act = all.filter((m) => m.status === "active"), timed = act.filter((m) => m.etaMax > 0);
          const avg = timed.length ? timed.reduce((s, m) => s + (m.etaMin + m.etaMax) / 2, 0) / timed.length : 0;
          const thr = act.filter((m) => m.freeOver).map((m) => m.freeOver), exp = countBy((o) => o.ship.method === "express");
          return [
            { label: "Active methods", value: act.length, icon: "ti-truck", tone: "gold", delta: `${all.length - act.length} paused`, deltaTone: "chip-sky", trend: [3, 3, 4, 4, 4, 5, act.length], note: "Offered at checkout" },
            { label: "Avg. delivery time", value: avg, decimals: 1, suffix: " days", icon: "ti-clock", tone: "sky", trend: [5, 5, 4.6, 4.4, 4.2, 4.1, avg], note: "Across timed methods" },
            { label: "Free shipping from", text: thr.length ? money(Math.min(...thr)) : "—", icon: "ti-gift", tone: "sage", delta: thr.length ? "Lowest threshold" : "None set", deltaTone: "chip-sky", note: thr.length ? `Highest is ${money(Math.max(...thr))}` : "No method offers free shipping" },
            { label: "Express share", value: pct(exp, db.orders.length), suffix: "%", icon: "ti-rocket", tone: "plum", delta: plural(exp, "order"), deltaTone: "chip-sky", trend: [12, 14, 15, 15, 17, 16, 18], note: "Of all orders placed" },
          ];
        }}
        card={(r, actions, api) => (
          <article className={`oc oc-hover flex flex-col p-5 ${r.status !== "active" ? "opacity-75" : ""}`} data-id={r.id}>
            <div className="flex items-start gap-3">
              <span className="oc-ico tone-gold"><i className={`ti ${r.icon}`} /></span>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-extrabold text-ink">{r.name}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted"><i className="ti ti-clock" />{etaText(r)}</p>
              </div>
              <Chip kind="state" status={onoff(r.status)} />
            </div>
            <p className="mt-3 line-clamp-2 min-h-[2rem] text-[11.5px] leading-snug text-muted">{r.desc}</p>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              <Metric label="Base" value={money(r.base)} tone="gold" /><Metric label="Per kg" value={r.perKg ? money(r.perKg) : "—"} tone="sage" /><Metric label="Free over" value={free(r)} tone="sky" />
            </dl>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Tag><i className="ti ti-cash" />{r.cod ? "COD available" : "No COD"}</Tag><Tag><i className="ti ti-map-2" />{plural(r.zones, "zone")}</Tag><Tag><i className="ti ti-shopping-cart" />{plural(r.orders, "order")}</Tag>
            </div>
            <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-3">
              <Switch checked={r.status === "active"} label={r.name + " active"} onChange={(on) => toggle(r, on, api.done)} />
              <span className="text-[11px] text-muted">{r.status === "active" ? "Active" : "Paused"}</span>
              <div className="ml-auto">{actions}</div>
            </div>
          </article>
        )}
        columns={[
          { h: "Method", render: (r) => (
            <div className="flex items-center gap-3">
              <span className="oc-ico tone-gold !size-9"><i className={`ti ${r.icon}`} /></span>
              <div className="min-w-0"><p className="truncate text-[13px] font-bold text-ink">{r.name}</p><p className="max-w-[16rem] truncate text-[11px] text-muted">{r.desc}</p></div>
            </div>
          ) },
          { h: "Delivery", render: (r) => etaText(r) },
          { h: "Base", cls: "num", render: (r) => money(r.base) },
          { h: "Per kg", cls: "num", render: (r) => (r.perKg ? money(r.perKg) : "—") },
          { h: "Free over", cls: "num", render: free },
          { h: "COD", render: (r) => (r.cod ? <i className="ti ti-check text-emerald-600" /> : <span className="text-muted">—</span>) },
          { h: "Zones", cls: "num", render: (r) => r.zones },
          { h: "Orders", cls: "num", render: (r) => num(r.orders) },
          { h: "Active", render: (r, api) => <Switch checked={r.status === "active"} label={r.name + " active"} onChange={(on) => toggle(r, on, api.done)} /> },
        ]}
        form={{
          title: (r) => (r ? "Edit shipping method" : "Add shipping method"), sub: (r) => (r ? r.name : "A delivery option for checkout."), icon: "ti-truck", add: "Add method",
          fields,
          defaults: () => ({ icon: "ti-truck", etaMin: 3, etaMax: 5, base: 60, perKg: 15, freeOver: 0, status: "active", cod: true }),
          toValues: (r) => ({ name: r.name, icon: r.icon, desc: r.desc, etaMin: r.etaMin, etaMax: r.etaMax, base: r.base, perKg: r.perKg, freeOver: r.freeOver, status: onoff(r.status), cod: !!r.cod }),
          validate: (v, r) => (db.shipMethods.some((m) => m.name.toLowerCase() === str(v.name).toLowerCase() && (!r || m.id !== r.id)) ? { name: "A method with this name already exists." } : {}),
          save: (v, r) => {
            const data = { name: str(v.name), icon: str(v.icon), desc: str(v.desc), etaMin: nm(v.etaMin), etaMax: nm(v.etaMax), base: nm(v.base), perKg: nm(v.perKg), freeOver: nm(v.freeOver), status: str(v.status), cod: !!v.cod };
            if (r) { const m = shipMethod(r.id); if (m) Object.assign(m, data); return `“${data.name}” updated`; }
            db.shipMethods.push({ id: uniqId(db.shipMethods, data.name), ...data });
            return `“${data.name}” added`;
          },
        }}
        del={{
          title: (r) => `Delete “${r.name}”?`, message: () => "It will be removed from every zone and its rates deleted.",
          block: (r) => (r.orders ? `“${r.name}” was used on ${plural(r.orders, "order")}. Pause it instead.` : ""),
          run: (r) => {
            db.shipMethods = db.shipMethods.filter((m) => m.id !== r.id);
            db.charges = (db.charges || []).filter((c) => c.methodId !== r.id);
            db.zones.forEach((z) => { z.methods = z.methods.filter((x) => x !== r.id); });
            return `“${r.name}” deleted`;
          },
        }}
        csv={{ file: "shipping-methods.csv", head: ["Method", "Min days", "Max days", "Base", "Per kg", "Free over", "COD", "Status", "Orders"], row: (r) => [r.name, r.etaMin, r.etaMax, r.base, r.perKg, r.freeOver, r.cod ? "yes" : "no", r.status, r.orders] }}
      />
    </div>
  );
}

function toggle(r: Row, on: boolean, done: (msg?: string, tone?: "success" | "info") => void) {
  const m = shipMethod(r.id);
  if (m) m.status = on ? "active" : "inactive";
  done(`“${r.name}” ${on ? "activated" : "paused"}`, on ? "success" : "info");
}
