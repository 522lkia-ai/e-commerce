"use no memo";
import { DefList, OrderLink, PartnerTag, Chip, Section, Timeline, TRACK_ICONS, methodName } from "@/components/shop";
import { addressLine, customer, partner, type Order } from "@/core/data/shop";
import { fmtDate } from "@/utils/format";
import { etaOf, isDone, shippedAt, stateOf } from "./helpers";

const IDX: Record<string, number> = { picked: 0, "in-transit": 1, "out-for-delivery": 2, delivered: 3 };
const LABELS = ["Picked up", "In transit", "Out for delivery", "Delivered"];
const ICONS = ["ti-package", "ti-truck", "ti-motorbike", "ti-circle-check"];

/** Four-step progress bar (picked up, in transit, out for delivery, delivered). */
export function Stepper({ o }: { o: Order }) {
  const cur = Math.max(0, ...o.tracking.map((e) => IDX[e.status] ?? 0));
  const bad = stateOf(o) === "delayed";
  return (
    <div className="steps" role="list">
      {LABELS.map((l, i) => (
        <div key={l} role="listitem" className={`step ${i < cur ? "is-done" : i === cur ? (bad ? "is-bad" : "is-done is-now") : ""}`}>
          <span><i className={`ti ${bad && i === cur ? "ti-alert-triangle" : ICONS[i]}`} /></span>{l}
        </div>
      ))}
    </div>
  );
}

/** Full tracking view: AWB, status, stepper, history timeline and delivery details. */
export default function TrackBlock({ o, drawer = false }: { o: Order; drawer?: boolean }) {
  const c = customer(o.customerId), p = partner(o.ship.partnerId), delivered = isDone(o);
  const events = o.tracking.map((e) => ({ status: e.status, label: e.note, loc: e.loc, at: e.at, note: "" }));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="code-pill">{o.ship.awb}</span>
        <Chip kind="ship" status={stateOf(o)} />
        <span className="text-xs text-muted"><OrderLink id={o.id} /> · <PartnerTag id={o.ship.partnerId} /> · {methodName(o.ship.method)}</span>
      </div>
      <Stepper o={o} />
      <div className={`grid gap-5 ${drawer ? "" : "lg:grid-cols-[1fr_18rem]"}`}>
        <div>
          <Section title="Tracking history">
            <Timeline events={events.length ? events : [{ status: "picked", label: "Awaiting pickup", loc: "", at: shippedAt(o), note: "" }]} icons={TRACK_ICONS} />
          </Section>
        </div>
        <div className="space-y-4">
          <DefList rows={[
            ["Customer", c ? c.name : "—"],
            ["Deliver to", <span key="a" className="font-normal">{addressLine(o.ship.address)}</span>],
            ["Weight", o.weight + " kg"],
            [delivered ? "Delivered" : "Expected by", delivered ? fmtDate(o.deliveredAt) : fmtDate(etaOf(o))],
            ["Courier", p ? p.name : "—"],
          ]} />
        </div>
      </div>
    </div>
  );
}
