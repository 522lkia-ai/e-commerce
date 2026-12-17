import { useState } from "react";
import { db, findItem, save } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { money, plural } from "@/utils/format";
import FormField from "@/components/ui/FormField";
import DlgShell from "./DlgShell";
import ItemSelect from "./ItemSelect";
import { createPo } from "./data";

export interface PoLine { sku: string; qty: number | "" }
let lineSeq = 0;
const nextKey = () => ++lineSeq;

interface Props { lines: PoLine[]; supplier: string; defaultSku: string; onClose: () => void; onSaved: () => void }

export default function PoDialog({ lines: initial, supplier: initialSupplier, defaultSku, onClose, onSaved }: Props) {
  "use no memo"; // reads the mutable catalog store during render
  const [supplier, setSupplier] = useState(initialSupplier);
  const [lines, setLines] = useState(() => initial.map((l) => ({ ...l, key: nextKey() })));
  const [err, setErr] = useState("");

  const patch = (key: number, p: Partial<PoLine>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...p } : l)));
  let units = 0, cost = 0;
  lines.forEach((l) => { const it = findItem(l.sku), q = Number(l.qty) || 0; if (it && q > 0) { units += q; cost += q * it.cost; } });
  const suppliers = [...new Set([...db.pos.map((p) => p.supplier), ...db.brands.map((b) => b.name + " Distribution")])];

  const submit = () => {
    setErr("");
    const name = supplier.trim();
    if (name.length < 2) return setErr("Enter a supplier name.");
    const merged = new Map<string, number>();
    lines.forEach((l) => { const q = Math.floor(Number(l.qty) || 0); if (q > 0) merged.set(l.sku, (merged.get(l.sku) || 0) + q); });
    if (!merged.size) { notify.warn("Add at least one line with a quantity."); return; }
    const po = createPo(name, [...merged].map(([sku, qty]) => ({ sku, qty })));
    if (!save()) notify.error("Storage is full, so this change will be lost on reload.");
    notify.success(`${po.id} placed with ${name}`);
    onSaved();
  };

  return (
    <DlgShell large title="New purchase order" subtitle="Order stock from a supplier. Receiving it later adds the units to Main Store." icon="ti-file-invoice" tone="sage" onClose={onClose} onSubmit={submit}
      submit={<button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-send" />Place order</button>}>
      <FormField label="Supplier" required htmlFor="po-supplier" error={err}>
        <input id="po-supplier" type="text" autoFocus className={`fld ${err ? "is-invalid" : ""}`} maxLength={50} placeholder="e.g. Nimbus Distribution" list="supplier-list" value={supplier} onChange={(e) => { setSupplier(e.target.value); setErr(""); }} />
        <datalist id="supplier-list">{suppliers.map((s) => <option key={s} value={s} />)}</datalist>
      </FormField>
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="fld-label !mb-0">Items</p>
          <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={() => setLines((ls) => [...ls, { key: nextKey(), sku: defaultSku, qty: "" }])}><i className="ti ti-plus" />Add line</button>
        </div>
        <div className="space-y-2">
          {lines.map((l) => (
            <div key={l.key} className="grid grid-cols-[minmax(0,1fr)_5.5rem_2rem] items-center gap-2">
              <ItemSelect small value={l.sku} onChange={(v) => patch(l.key, { sku: v })} />
              <input type="number" min={1} step={1} className="fld fld-sm tabular-nums" placeholder="Qty" aria-label="Quantity" value={l.qty} onChange={(e) => patch(l.key, { qty: e.target.value === "" ? "" : Number(e.target.value) })} />
              <button type="button" className="ibtn is-danger" aria-label="Remove line" onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((x) => x.key !== l.key) : ls))}><i className="ti ti-x" /></button>
            </div>
          ))}
        </div>
      </div>
      <p className="flex items-center justify-between rounded-2xl bg-surface-2 p-3 text-xs text-muted" role="status">
        <span>{plural(units, "unit")} across {plural(lines.length, "line")}</span><b className="text-sm text-ink">{money(cost)}</b>
      </p>
    </DlgShell>
  );
}
