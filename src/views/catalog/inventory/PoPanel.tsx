import { useState } from "react";
import type { PurchaseOrder } from "@/core/data/catalog";
import { ago, money, plural } from "@/utils/format";
import Chip from "@/components/ui/Chip";
import Empty from "@/components/ui/Empty";
import Thumb from "@/components/ui/Thumb";
import { label, type InvItem } from "./data";

export interface Suggestion { i: InvItem; qty: number; ordered: boolean }

interface Props {
  suggestions: Suggestion[];
  pos: PurchaseOrder[];
  onCreate: (qty: Record<string, string>) => void;
  onReceive: (id: string) => void;
  onCancel: (po: PurchaseOrder) => void;
}

function PoCard({ p, onReceive, onCancel }: { p: PurchaseOrder; onReceive: () => void; onCancel: () => void }) {
  "use no memo"; // reads the mutable catalog store during render
  const total = p.items.reduce((s, l) => s + l.qty * l.cost, 0), units = p.items.reduce((s, l) => s + l.qty, 0);
  return (
    <article className="rev-card">
      <div className="flex flex-wrap items-center gap-2"><b className="text-sm text-ink">{p.id}</b><Chip status={p.status} /><span className="ml-auto text-[11px] text-muted">{ago(p.createdAt)}</span></div>
      <p className="mt-1 text-xs text-muted"><i className="ti ti-building-factory-2 mr-1" />{p.supplier}</p>
      <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-xs">
        {p.items.map((l, k) => <li key={k} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate text-ink">{l.name} <span className="text-muted">{l.sku}</span></span><b className="tabular-nums">× {l.qty}</b></li>)}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <span className="text-xs text-muted">{plural(units, "unit")} · <b className="text-ink">{money(total)}</b></span>
        {p.status === "ordered"
          ? <span className="ml-auto flex gap-2">
              <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={onCancel}><i className="ti ti-x" />Cancel</button>
              <button type="button" className="btn-primary !rounded-lg !px-3 !py-1.5" onClick={onReceive}><i className="ti ti-package-import" />Receive stock</button>
            </span>
          : <span className="ml-auto text-[11px] text-muted">{p.status === "received" ? "Added to Main Store" : "No stock added"}</span>}
      </div>
    </article>
  );
}

/** Purchase orders tab: reorder suggestions plus the order cards. */
export default function PoPanel({ suggestions: sg, pos, onCreate, onReceive, onCancel }: Props) {
  "use no memo"; // reads the mutable catalog store during render
  const [sq, setSq] = useState<Record<string, string>>({});
  const pending = sg.filter((s) => !s.ordered);
  const sorted = pos.slice().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  return (
    <div className="space-y-5 px-4 pb-5 sm:px-5">
      <div className="rounded-2xl border border-line bg-surface-2/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-ink"><i className="ti ti-bulb text-amber-600" />Reorder suggestions</h3>
            <p className="text-[11px] text-muted">Active products at or below their reorder point, sized to cover about three times that level.</p>
          </div>
          {pending.length > 0 && <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => onCreate(Object.fromEntries(pending.map((s) => [s.i.sku, sq[s.i.sku] ?? String(s.qty)])))}><i className="ti ti-file-invoice" />Create purchase orders</button>}
        </div>
        {sg.length ? (
          <>
            <ul className="mt-3 grid gap-2 lg:grid-cols-2">
              {sg.slice(0, 10).map((s) => (
                <li key={s.i.sku} className={`li-row tone-${s.i.product.tone}`}>
                  <Thumb image={s.i.product.image} tone={s.i.product.tone} icon={s.i.product.icon} size="2.3rem" />
                  <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{label(s.i)}</p><p className="text-[11px] text-muted">{s.i.total} on hand · reorder at {s.i.reorder}</p></div>
                  {s.ordered
                    ? <span className="chip chip-sky">On order</span>
                    : <label className="flex items-center gap-1.5 text-[11px] text-muted">Order<input type="number" min={0} step={1} className="cell-in !w-16" value={sq[s.i.sku] ?? s.qty} onChange={(e) => setSq((m) => ({ ...m, [s.i.sku]: e.target.value }))} aria-label={`Quantity to order for ${label(s.i)}`} /></label>}
                </li>
              ))}
            </ul>
            {sg.length > 10 && <p className="mt-2 text-center text-[11px] text-muted">+{sg.length - 10} more</p>}
          </>
        ) : <p className="mt-3 rounded-xl bg-success/10 p-3 text-center text-xs font-semibold text-success">Everything is above its reorder point.</p>}
      </div>
      {pos.length
        ? <div className="grid gap-4 lg:grid-cols-2">{sorted.map((p) => <PoCard key={p.id} p={p} onReceive={() => onReceive(p.id)} onCancel={() => onCancel(p)} />)}</div>
        : <Empty icon="ti-file-invoice" title="No purchase orders yet" text="Create one from the suggestions above or with New purchase order." />}
    </div>
  );
}
