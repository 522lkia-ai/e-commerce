"use no memo";
import type { CSSProperties } from "react";
import { ListPage, Metric, Tag, type FormField } from "@/components/shop";
import Stars from "@/components/ui/Stars";
import Switch from "@/components/ui/Switch";
import { db, partner, type Partner } from "@/core/data/shop";
import { all_routes } from "@/routes/all_routes";
import { money, plural } from "@/utils/format";
import { countBy, initialsOf, nm, statusOpts, str, uniqId } from "./shared/helpers";

type Row = Partner & { live: number; delivered: number; total: number };

const GRADS = [["#0E8A9C", "#22B8CF"], ["#6d4aa8", "#a78bfa"], ["#b45a32", "#f0a27f"], ["#3d7a55", "#6fd39a"], ["#c0577f", "#f472b6"], ["#2f6694", "#4f86b5"]];

const Logo = ({ p, size = "3.2rem" }: { p: Partner; size?: string }) => (
  <span className="brand-logo" style={{ "--s": size, "--bg": `linear-gradient(135deg,${p.from},${p.to})`, "--glow": `${p.from}88` } as CSSProperties}>{initialsOf(p.name)}</span>
);

const fields: FormField[] = [
  { id: "name", label: "Partner name", required: true, maxlength: 30 },
  { id: "contact", label: "Contact email", type: "email", required: true },
  { id: "phone", label: "Phone", type: "tel", maxlength: 20 },
  { id: "rate", label: "Rate per kg", type: "number", min: 0, prefix: "₹", required: true },
  { id: "desc", label: "Services", type: "textarea", rows: 2, max: 120 },
  { id: "avgDays", label: "Avg. delivery (days)", type: "number", min: 0, max: 30, required: true },
  { id: "onTime", label: "On-time rate", type: "number", min: 0, max: 100, suffix: "%", required: true },
  { id: "rating", label: "Rating", type: "number", min: 1, max: 5, step: "0.1", required: true },
  { id: "status", label: "Status", type: "select", options: statusOpts },
  { id: "cod", label: "Cash on delivery", type: "switch", hint: "Partner collects and remits COD payments." },
];

/** Delivery Partners (/delivery-partners): courier cards with performance, COD and status. */
export default function DeliveryPartners() {
  return (
    <div className="space-y-5">
      <ListPage<Row>
        group="shipping" current="deliveryPartners" title="Delivery Partners" groupTo="shippingMethods" icon="ti-users-group"
        description="Couriers and riders that carry your parcels. Compare on-time performance, speed and cost, and switch partners on or off."
        pageKey="ship-partners" noun="partner" searchPlaceholder="Search partners…" cardGrid="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        rows={() => db.partners.map((p) => ({
          ...p,
          live: countBy((o) => o.ship.partnerId === p.id && o.status === "shipped"),
          delivered: countBy((o) => o.ship.partnerId === p.id && ["delivered", "returned"].includes(o.status)),
          total: countBy((o) => o.ship.partnerId === p.id),
        }))}
        search={(p) => p.name + " " + p.desc + " " + p.contact}
        sorts={{
          name: ["Name A–Z", (a, b) => a.name.localeCompare(b.name)],
          ontime: ["Best on-time", (a, b) => b.onTime - a.onTime],
          rating: ["Top rated", (a, b) => b.rating - a.rating],
          cost: ["Lowest rate", (a, b) => a.rate - b.rate],
          live: ["Most in transit", (a, b) => b.live - a.live],
        }}
        tabs={[["active", "Active", (p) => p.status === "active"], ["inactive", "Inactive", (p) => p.status !== "active"]]}
        filters={[{ id: "cod", label: "COD", all: "COD: any", options: [["yes", "Handles COD"], ["no", "No COD"]], test: (p, v) => (v === "yes") === !!p.cod }]}
        empty={{ icon: "ti-users-group", title: "No delivery partners", text: "Add a courier to start shipping." }}
        kpis={(all) => {
          const act = all.filter((p) => p.status === "active"), avg = act.length ? act.reduce((s, p) => s + p.onTime, 0) / act.length : 0, best = [...act].sort((a, b) => b.onTime - a.onTime)[0];
          return [
            { label: "Active partners", value: act.length, icon: "ti-users-group", tone: "gold", delta: `${all.length - act.length} inactive`, deltaTone: "chip-sky", trend: [3, 4, 4, 5, 5, 6, act.length], note: "Couriers and riders in use" },
            { label: "Avg. on-time rate", value: avg, decimals: 1, suffix: "%", icon: "ti-clock-check", tone: "sage", delta: "+1.2%", deltaIcon: "ti-trending-up", trend: [90, 91, 91, 92, 93, 93, avg], note: "Across active partners" },
            { label: "In transit now", value: all.reduce((s, p) => s + p.live, 0), icon: "ti-truck-delivery", tone: "sky", delta: "Live", deltaTone: "chip-sky", trend: [6, 8, 7, 9, 10, 9, 10], note: "Shipments on the road" },
            { label: "Best performer", text: best ? best.name : "—", icon: "ti-trophy", tone: "plum", delta: best ? best.onTime + "% on time" : "", deltaTone: "chip-sky", note: best ? `Avg. ${best.avgDays} days per parcel` : "" },
          ];
        }}
        card={(p, actions, api) => (
          <article className={`oc oc-hover flex flex-col p-5 ${p.status !== "active" ? "opacity-75" : ""}`} data-id={p.id}>
            <div className="flex items-start gap-3">
              <Logo p={p} />
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-extrabold text-ink">{p.name}</h3>
                <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted"><Stars rating={p.rating} /><b className="text-ink">{p.rating.toFixed(1)}</b></p>
                <p className="mt-0.5 truncate text-[11px] text-muted">{p.contact}</p>
              </div>
              {p.cod ? <span className="chip chip-up">COD</span> : null}
            </div>
            <p className="mt-3 line-clamp-2 min-h-[2rem] text-[11.5px] leading-snug text-muted">{p.desc}</p>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
              <Metric label="On time" value={p.onTime + "%"} tone="sage" /><Metric label="Avg. days" value={p.avgDays} tone="sky" /><Metric label="Rate / kg" value={p.rate ? money(p.rate) : "Own fleet"} tone="gold" />
            </dl>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Tag><i className="ti ti-truck-delivery" />{p.live} in transit</Tag><Tag><i className="ti ti-circle-check" />{p.delivered} delivered</Tag>
            </div>
            <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-3">
              <Switch checked={p.status === "active"} label={p.name + " active"} onChange={(on) => {
                const t = partner(p.id);
                if (t) t.status = on ? "active" : "inactive";
                api.done(`“${p.name}” ${on ? "activated" : "deactivated"}`, on ? "success" : "info");
              }} />
              <span className="text-[11px] text-muted">{p.status === "active" ? "Active" : "Inactive"}</span>
              <div className="ml-auto">{actions}</div>
            </div>
          </article>
        )}
        actions={[{ id: "track", icon: "ti-map-pin", label: "Shipments", href: (p) => `${all_routes.shipmentTracking}?partner=${encodeURIComponent(p.id)}` }]}
        form={{
          title: (p) => (p ? "Edit partner" : "Add delivery partner"), sub: (p) => (p ? p.name : "A courier or rider fleet."), icon: "ti-users-group", size: "lg", add: "Add partner",
          fields,
          defaults: () => ({ rate: 45, avgDays: 4, onTime: 90, rating: 4, status: "active", cod: true }),
          toValues: (p) => ({ name: p.name, contact: p.contact, phone: p.phone, rate: p.rate, desc: p.desc, avgDays: p.avgDays, onTime: p.onTime, rating: p.rating, status: p.status === "active" ? "active" : "inactive", cod: !!p.cod }),
          save: (v, p) => {
            const data = { name: str(v.name), contact: str(v.contact), phone: str(v.phone), rate: nm(v.rate), desc: str(v.desc), avgDays: nm(v.avgDays), onTime: nm(v.onTime), rating: nm(v.rating), status: str(v.status), cod: !!v.cod };
            if (p) { const t = partner(p.id); if (t) Object.assign(t, data); return `“${data.name}” updated`; }
            const g = GRADS[db.partners.length % GRADS.length];
            db.partners.push({ id: uniqId(db.partners, data.name), from: g[0], to: g[1], createdAt: new Date().toISOString(), ...data });
            return `“${data.name}” added`;
          },
        }}
        del={{
          title: (p) => `Delete “${p.name}”?`, message: () => "Past shipments keep their courier name only if you pause the partner instead.",
          block: (p) => (p.total ? `“${p.name}” has handled ${plural(p.total, "shipment")}. Deactivate it instead.` : ""),
          run: (p) => { db.partners = db.partners.filter((x) => x.id !== p.id); return `“${p.name}” deleted`; },
        }}
        csv={{ file: "delivery-partners.csv", head: ["Partner", "Contact", "Rate / kg", "Avg days", "On time %", "Rating", "COD", "Status", "In transit", "Delivered"], row: (p) => [p.name, p.contact, p.rate, p.avgDays, p.onTime, p.rating, p.cod ? "yes" : "no", p.status, p.live, p.delivered] }}
      />
    </div>
  );
}
