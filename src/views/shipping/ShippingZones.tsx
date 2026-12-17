"use no memo";
import { ListPage, Tag, type FormField } from "@/components/shop";
import Switch from "@/components/ui/Switch";
import { STATES, db, shipMethod, uid, zone, type Zone } from "@/core/data/shop";
import { num, pct, plural } from "@/utils/format";
import { countBy, nm, onoff, statusOpts, str, uniqId } from "./shared/helpers";

type Row = Zone & { orders: number };

const mName = (id: string) => shipMethod(id)?.name || id;
const parseStates = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const parseMethods = (s: string) => s.split(/[,\n]/).map((x) => x.trim().toLowerCase()).filter(Boolean).map((x) => db.shipMethods.find((m) => m.id === x || m.name.toLowerCase() === x)?.id || x);
const allStates = [...STATES, "Meghalaya", "Manipur", "Jammu & Kashmir", "Andaman & Nicobar"];

function Chips({ arr, max, fmt = (x: string) => x }: { arr: string[]; max: number; fmt?: (x: string) => string }) {
  return (
    <div className="flex flex-wrap gap-1">
      {arr.slice(0, max).map((x) => <Tag key={x}>{fmt(x)}</Tag>)}
      {arr.length > max && <span className="tag" title={arr.slice(max).map(fmt).join(", ")}>+{arr.length - max}</span>}
    </div>
  );
}

const fields = (): FormField[] => [
  { id: "name", label: "Zone name", required: true, maxlength: 40, placeholder: "e.g. Western Ghats" },
  { id: "pins", label: "Pin code range", placeholder: "All pin codes", maxlength: 60 },
  { id: "states", label: "States", type: "textarea", rows: 3, max: 400, required: true, hint: "Comma-separated, e.g. Kerala, Tamil Nadu.", validate: (v) => { const bad = parseStates(str(v)).filter((s) => !allStates.some((x) => x.toLowerCase() === s.toLowerCase())); return bad.length ? "Unknown state: " + bad.join(", ") : ""; } },
  { id: "methods", label: "Methods offered", type: "textarea", rows: 2, max: 200, required: true, hint: "Comma-separated: " + db.shipMethods.map((m) => m.name).join(", "), validate: (v) => { const bad = parseMethods(str(v)).filter((id) => !db.shipMethods.some((m) => m.id === id)); return bad.length ? "Unknown method: " + bad.join(", ") : ""; } },
  { id: "etaAdd", label: "Extra delivery days", type: "number", min: 0, max: 15 },
  { id: "status", label: "Status", type: "select", options: statusOpts },
  { id: "cod", label: "Cash on delivery", type: "switch", hint: "Allow COD orders in this zone." },
];

/** Shipping Zones (/shipping-zones): groups of states with the methods offered, extra days and COD. */
export default function ShippingZones() {
  return (
    <div className="space-y-5">
      <ListPage<Row>
        group="shipping" current="shippingZones" title="Shipping Zones" groupTo="shippingMethods" icon="ti-map-2"
        description="Group states into delivery zones. Each zone decides which methods are offered, how many days it adds and whether cash on delivery is allowed."
        pageKey="ship-zones" noun="zone" minWidth="56rem" searchPlaceholder="Search zones or states…"
        rows={() => db.zones.map((z) => ({ ...z, orders: countBy((o) => o.ship.zoneId === z.id) }))}
        search={(z) => z.name + " " + z.states.join(" ") + " " + z.pins}
        sorts={{
          name: ["Name A–Z", (a, b) => a.name.localeCompare(b.name)],
          orders: ["Most orders", (a, b) => b.orders - a.orders],
          states: ["Most states", (a, b) => b.states.length - a.states.length],
        }}
        tabs={[["active", "Active", (z) => z.status === "active"], ["inactive", "Inactive", (z) => z.status !== "active"]]}
        filters={[{ id: "method", label: "Method", all: "All methods", options: () => db.shipMethods.map((m) => [m.id, m.name] as const), test: (z, v) => z.methods.includes(v) }]}
        empty={{ icon: "ti-map-off", title: "No zones yet", text: "Create a zone to start delivering to an area." }}
        kpis={(all) => {
          const act = all.filter((z) => z.status === "active"), covered = new Set(act.flatMap((z) => z.states)), top = [...all].sort((a, b) => b.orders - a.orders)[0];
          return [
            { label: "Zones", value: all.length, icon: "ti-map-2", tone: "gold", delta: `${act.length} active`, trend: [3, 4, 4, 5, 5, 6, all.length], note: "Delivery areas you serve" },
            { label: "States covered", value: covered.size, suffix: " / 36", icon: "ti-map-pin", tone: "sage", delta: pct(covered.size, 36) + "%", trend: [14, 17, 19, 22, 24, 27, covered.size], note: "States and union territories" },
            { label: "COD zones", value: all.filter((z) => z.cod && z.status === "active").length, icon: "ti-cash", tone: "sky", delta: `${all.filter((z) => !z.cod).length} without`, deltaTone: "chip-sky", note: "Where cash on delivery works" },
            { label: "Busiest zone", text: top && top.orders ? top.name.split(" · ")[0] : "—", icon: "ti-trophy", tone: "plum", delta: top ? plural(top.orders, "order") : "", deltaTone: "chip-sky", note: "By orders placed" },
          ];
        }}
        columns={[
          { h: "Zone", render: (z) => <><p className="text-[13px] font-bold text-ink">{z.name}</p><p className="text-[11px] text-muted">{plural(z.states.length, "state")}</p></> },
          { h: "States", render: (z) => <Chips arr={z.states} max={3} /> },
          { h: "Pin codes", render: (z) => <span className="text-xs">{z.pins}</span> },
          { h: "Methods", render: (z) => <Chips arr={z.methods} max={2} fmt={mName} /> },
          { h: "Extra days", cls: "num", render: (z) => (z.etaAdd ? "+" + z.etaAdd : "—") },
          { h: "COD", render: (z) => (z.cod ? <i className="ti ti-check text-emerald-600" /> : <span className="text-muted">—</span>) },
          { h: "Orders", cls: "num", render: (z) => num(z.orders) },
          { h: "Active", render: (z, api) => (
            <Switch checked={z.status === "active"} label={z.name + " active"} onChange={(on) => {
              const t = zone(z.id);
              if (t) t.status = on ? "active" : "inactive";
              api.done(`“${z.name}” ${on ? "activated" : "paused"}`, on ? "success" : "info");
            }} />
          ) },
        ]}
        form={{
          title: (z) => (z ? "Edit zone" : "Add zone"), sub: (z) => (z ? z.name : "Group states into a delivery zone."), icon: "ti-map-2", size: "lg", add: "Add zone",
          fields,
          defaults: () => ({ pins: "All pin codes", etaAdd: 0, status: "active", cod: true }),
          toValues: (z) => ({ name: z.name, pins: z.pins, states: z.states.join(", "), methods: z.methods.map(mName).join(", "), etaAdd: z.etaAdd, status: onoff(z.status), cod: !!z.cod }),
          save: (v, z) => {
            const canon = parseStates(str(v.states)).map((s) => allStates.find((x) => x.toLowerCase() === s.toLowerCase()) || s);
            const data = { name: str(v.name), pins: str(v.pins) || "All pin codes", states: [...new Set(canon)], methods: [...new Set(parseMethods(str(v.methods)))], etaAdd: nm(v.etaAdd), status: str(v.status), cod: !!v.cod };
            if (z) { const t = zone(z.id); if (t) Object.assign(t, data); return `“${data.name}” updated`; }
            const id = uniqId(db.zones, "z-" + data.name);
            db.zones.push({ id, ...data });
            data.methods.filter((m) => m !== "pickup").forEach((m) => {
              const sm = shipMethod(m);
              if (sm) db.charges.push({ id: uid("ch"), zoneId: id, methodId: m, base: sm.base, perKg: sm.perKg, freeOver: sm.freeOver, status: "active" });
            });
            return `“${data.name}” added`;
          },
        }}
        del={{
          title: (z) => `Delete “${z.name}”?`, message: () => "Its delivery charge rules are removed too.",
          block: (z) => (z.orders ? `“${z.name}” has ${plural(z.orders, "order")}. Pause it instead.` : ""),
          run: (z) => { db.zones = db.zones.filter((x) => x.id !== z.id); db.charges = (db.charges || []).filter((c) => c.zoneId !== z.id); return `“${z.name}” deleted`; },
        }}
        csv={{ file: "shipping-zones.csv", head: ["Zone", "States", "Pin codes", "Methods", "Extra days", "COD", "Status", "Orders"], row: (z) => [z.name, z.states.join("; "), z.pins, z.methods.map(mName).join("; "), z.etaAdd, z.cod ? "yes" : "no", z.status, z.orders] }}
      />
    </div>
  );
}

