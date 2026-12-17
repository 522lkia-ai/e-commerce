"use no memo";
import { useState, type FormEvent } from "react";
import { Chip, CustCell, ListPage, OrderLink, PartnerTag, methodName } from "@/components/shop";
import Empty from "@/components/ui/Empty";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { customer, db, partner, pushTracking, setStatus, type Order } from "@/core/data/shop";
import { ago, fmtDate, pct } from "@/utils/format";
import TrackBlock from "./shared/TrackBlock";
import { etaOf, isDone, isLive, lastEv, shippedAt, stateOf } from "./shared/helpers";

const rows = (): Order[] => db.orders.filter((o) => o.ship && o.ship.awb);

type Result = { kind: "none" } | { kind: "found"; id: string } | { kind: "miss"; raw: string };
function lookup(raw: string): Result {
  const q = raw.trim().toLowerCase();
  if (!q) return { kind: "none" };
  const o = rows().find((x) => x.ship.awb.toLowerCase() === q || x.id.toLowerCase() === q || x.id.toLowerCase() === "ord-" + q);
  return o ? { kind: "found", id: o.id } : { kind: "miss", raw: raw.trim() };
}

/** Shipment Tracking (/shipment-tracking): AWB lookup plus the live shipment list with scan, delay and delivery actions. */
export default function ShipmentTracking() {
  const [initial] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get("awb") || p.get("order") || "";
  });
  const [input, setInput] = useState(initial);
  const [result, setResult] = useState<Result>(() => lookup(initial));

  const showResult = () => {
    if (result.kind === "miss") return <Empty icon="ti-map-search" title="No shipment found" text={`Nothing matches “${result.raw}”. Check the AWB or order ID and try again.`} />;
    const o = result.kind === "found" ? rows().find((x) => x.id === result.id) : undefined;
    return o ? <div className="rounded-2xl border border-line p-4 sm:p-5"><TrackBlock o={o} /></div> : null;
  };

  return (
    <div className="space-y-5">
      <ListPage<Order>
        group="shipping" current="shipmentTracking" title="Shipment Tracking" groupTo="shippingMethods" icon="ti-map-pin"
        description="Follow every parcel from the warehouse to the doorstep. Look up an AWB, log a scan, flag a delay or mark a delivery."
        pageKey="ship-tracking" noun="shipment" per={10} minWidth="64rem" searchPlaceholder="Search AWB, order, customer or city…"
        rows={rows}
        search={(o) => [o.ship.awb, o.id, customer(o.customerId)?.name, o.ship.address.city, o.ship.address.state].join(" ")}
        sorts={{
          recent: ["Latest update", (a, b) => new Date(lastEv(b).at).getTime() - new Date(lastEv(a).at).getTime()],
          eta: ["Earliest ETA", (a, b) => etaOf(a).getTime() - etaOf(b).getTime()],
          oldest: ["Oldest shipped", (a, b) => new Date(shippedAt(a)).getTime() - new Date(shippedAt(b)).getTime()],
        }}
        tabs={[
          ["transit", "In transit", (o) => o.status === "shipped" && o.shipState === "in-transit"],
          ["ofd", "Out for delivery", (o) => o.status === "shipped" && o.shipState === "out-for-delivery"],
          ["delayed", "Delayed", (o) => o.status === "shipped" && o.shipState === "delayed"],
          ["delivered", "Delivered", isDone],
        ]}
        filters={[
          { id: "partner", label: "Partner", all: "All partners", options: () => db.partners.map((p) => [p.id, p.name] as const), test: (o, v) => o.ship.partnerId === v },
          { id: "method", label: "Method", all: "All methods", options: () => db.shipMethods.filter((m) => m.id !== "pickup").map((m) => [m.id, m.name] as const), test: (o, v) => o.ship.method === v },
        ]}
        empty={{ icon: "ti-truck-off", title: "No shipments", text: "Shipments appear here once an order is handed to a courier." }}
        kpis={(all) => {
          const n = (s: string) => all.filter((o) => o.status === "shipped" && o.shipState === s).length, del = all.filter(isDone);
          const ok = del.filter((o) => new Date(o.deliveredAt) <= etaOf(o)).length;
          return [
            { label: "In transit", value: n("in-transit"), icon: "ti-truck", tone: "sky", delta: "On the way", deltaTone: "chip-sky", trend: [5, 6, 5, 7, 8, 7, 8], note: "Between hubs" },
            { label: "Out for delivery", value: n("out-for-delivery"), icon: "ti-motorbike", tone: "plum", delta: "Today", deltaTone: "chip-sky", trend: [1, 2, 2, 3, 2, 3, 3], note: "With the delivery agent" },
            { label: "Delayed", value: n("delayed"), icon: "ti-alert-triangle", tone: "clay", delta: n("delayed") ? "Needs action" : "All clear", deltaTone: n("delayed") ? "chip-down" : "chip-up", trend: [1, 0, 2, 1, 2, 3, 3], note: "Failed attempts or exceptions" },
            { label: "Delivered on time", value: pct(ok, del.length), suffix: "%", icon: "ti-circle-check", tone: "sage", delta: `${ok} of ${del.length}`, trend: [88, 90, 89, 92, 91, 93, 92], note: "Within the promised window" },
          ];
        }}
        top={() => (
          <section className="oc rise rise-1 p-5" aria-label="Track a shipment">
            <form
              id="tracker-form" className="flex flex-wrap items-center gap-3" noValidate
              onSubmit={(e: FormEvent) => { e.preventDefault(); setResult(lookup(input)); }}
            >
              <span className="oc-ico tone-sky"><i className="ti ti-map-search" /></span>
              <div className="min-w-0 flex-1 basis-56"><p className="text-sm font-extrabold text-ink">Track a shipment</p><p className="text-xs text-muted">Enter an AWB number or an order ID.</p></div>
              <div className="sfld !max-w-sm flex-1 basis-64">
                <i className="ti ti-barcode" />
                <input id="tracker-q" type="search" className="fld" placeholder="e.g. DEL1234567890 or ORD-1048" aria-label="AWB or order ID" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} />
              </div>
              <button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-search" />Track</button>
            </form>
            <div id="tracker-out" className="mt-4" aria-live="polite">{showResult()}</div>
          </section>
        )}
        columns={[
          { h: "AWB", render: (o, api) => <button type="button" className="code-pill hover:border-primary" onClick={() => api.openDrawer(o.id)}>{o.ship.awb}</button> },
          { h: "Order", render: (o) => <OrderLink id={o.id} /> },
          { h: "Customer", render: (o) => <CustCell c={customer(o.customerId)} /> },
          { h: "Destination", render: (o) => <><p className="text-xs font-semibold text-ink">{o.ship.address.city}</p><p className="text-[11px] text-muted">{o.ship.address.state}</p></> },
          { h: "Partner", render: (o) => <><PartnerTag id={o.ship.partnerId} /><p className="text-[11px] text-muted">{methodName(o.ship.method)}</p></> },
          { h: "Status", render: (o) => <Chip kind="ship" status={stateOf(o)} /> },
          { h: "Last update", render: (o) => { const e = lastEv(o); return <><p className="max-w-[12rem] truncate text-xs font-semibold text-ink">{e.loc}</p><p className="text-[11px] text-muted">{ago(e.at)}</p></>; } },
          { h: "ETA", render: (o) => (isDone(o)
            ? <span className="text-xs text-muted">{fmtDate(o.deliveredAt)}</span>
            : <span className={`text-xs font-semibold ${stateOf(o) === "delayed" || etaOf(o).getTime() < Date.now() ? "text-danger" : "text-ink"}`}>{fmtDate(etaOf(o))}</span>) },
        ]}
        actions={[
          {
            id: "scan", icon: "ti-scan", label: "Add scan", when: isLive,
            run: async (o, api) => {
              const v = await api.form({
                title: "Add scan event", sub: `${o.ship.awb} · ${o.id}`, icon: "ti-scan",
                fields: [
                  { id: "status", label: "Status", type: "select", options: [["in-transit", "In transit"], ["out-for-delivery", "Out for delivery"], ["exception", "Delivery exception"], ["delivered", "Delivered"]] },
                  { id: "loc", label: "Location", required: true, maxlength: 40, span: 2, placeholder: "e.g. Pune hub" },
                  { id: "note", label: "Note", type: "textarea", rows: 2, max: 120 },
                ],
              }, { status: "in-transit", loc: o.ship.address.city });
              if (!v) return;
              const status = String(v.status), note = String(v.note || "");
              if (status === "delivered") { setStatus(o, "delivered", note); api.done(`${o.id} marked delivered`); return; }
              const dflt: Record<string, string> = { "in-transit": "Shipment in transit", "out-for-delivery": "Out for delivery with the courier", exception: "Delivery exception reported" };
              pushTracking(o, status, String(v.loc), note || dflt[status]);
              o.shipState = status === "exception" ? "delayed" : status;
              o.updatedAt = new Date().toISOString();
              api.done("Scan added");
            },
          },
          {
            id: "track", icon: "ti-map-search", label: "Track",
            run: (o) => {
              setInput(o.ship.awb);
              setResult(lookup(o.ship.awb));
              document.getElementById("tracker-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
            },
          },
          {
            id: "delay", icon: "ti-alert-triangle", label: "Flag delay", when: (o) => isLive(o) && o.shipState !== "delayed",
            run: async (o, api) => {
              const v = await api.form({ title: "Flag a delay", sub: o.ship.awb, icon: "ti-alert-triangle", tone: "clay", fields: [{ id: "note", label: "What happened?", type: "textarea", required: true, rows: 3, max: 140, placeholder: "e.g. Address not found, rescheduled" }], submit: "Flag delay" }, {});
              if (!v) return;
              pushTracking(o, "exception", lastEv(o).loc, String(v.note));
              o.shipState = "delayed";
              o.updatedAt = new Date().toISOString();
              api.done("Shipment flagged as delayed", "warning");
            },
          },
          {
            id: "deliver", icon: "ti-circle-check", label: "Mark delivered", when: isLive,
            run: async (o, api) => {
              if (!(await confirmBox({ title: `Mark ${o.id} delivered?`, message: "The order moves to Delivered and COD payments are recorded as collected.", confirm: "Mark delivered", tone: "warning", icon: "ti-circle-check" }))) return;
              setStatus(o, "delivered", "Marked delivered by Admin");
              api.done(`${o.id} marked delivered`);
            },
          },
        ]}
        detail={(o, api) => ({
          thumb: <span className="oc-ico tone-sky"><i className="ti ti-package" /></span>,
          title: o.ship.awb, sub: `${o.id} · ${partner(o.ship.partnerId)?.name || ""}`,
          body: <TrackBlock o={o} drawer />,
          foot: isLive(o) ? (
            <>
              <button type="button" className="btn-soft" onClick={() => void api.run("scan", o)}><i className="ti ti-scan" />Add scan</button>
              <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => void api.run("deliver", o)}><i className="ti ti-circle-check" />Mark delivered</button>
            </>
          ) : undefined,
        })}
        csv={{ file: "shipments.csv", head: ["AWB", "Order", "Customer", "City", "State", "Partner", "Method", "Status", "ETA"], row: (o) => [o.ship.awb, o.id, customer(o.customerId)?.name, o.ship.address.city, o.ship.address.state, partner(o.ship.partnerId)?.name, methodName(o.ship.method), stateOf(o), etaOf(o).toISOString().slice(0, 10)] }}
      />
    </div>
  );
}
