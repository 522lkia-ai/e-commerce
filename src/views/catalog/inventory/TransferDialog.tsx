import { useState } from "react";
import { OUTLETS, db, findItem, logMove, outletName, save } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { plural } from "@/utils/format";
import { Select } from "@/components/prime/Select";
import FormField from "@/components/ui/FormField";
import DlgShell from "./DlgShell";
import ItemSelect from "./ItemSelect";
import { moveStock, outletOptions } from "./data";

interface Props { sku: string; from: string; onClose: () => void; onSaved: () => void }

export default function TransferDialog({ sku: initialSku, from: initialFrom, onClose, onSaved }: Props) {
  "use no memo"; // reads the mutable catalog store during render
  const [sku, setSku] = useState(initialSku);
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState<string>(OUTLETS.find((o) => o.id !== initialFrom)!.id);
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<{ qty?: string; to?: string }>({});

  const it = findItem(sku);
  const have = it ? it.outlets[from] || 0 : 0;
  const q = Number(qty);
  const ok = qty !== "" && Number.isInteger(q) && q >= 1;
  const bad = ok && q > have;

  const changeFrom = (f: string) => {
    setFrom(f);
    if (to === f) setTo(OUTLETS.find((o) => o.id !== f)!.id);
  };

  const submit = () => {
    setErr({});
    if (!it) return;
    if (from === to) return setErr({ to: "Choose a different outlet." });
    if (!ok) return setErr({ qty: "Enter a whole number of at least 1." });
    if (q > have) return setErr({ qty: `Only ${have} units available at ${outletName(from)}.` });
    moveStock(it.sku, from, to, q);
    logMove({ type: "transfer", sku: it.sku, name: it.name, qty: q, outlet: from, to, ref: "TR-" + (100 + db.movements.length), note: note.trim() });
    if (!save()) notify.error("Storage is full, so this change will be lost on reload.");
    notify.success(`Moved ${plural(q, "unit")} from ${outletName(from)} to ${outletName(to)}`);
    onSaved();
  };

  return (
    <DlgShell title="Transfer stock" subtitle="Move units from one outlet to another." icon="ti-arrows-exchange" tone="sky" onClose={onClose} onSubmit={submit}
      submit={<button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-arrows-exchange" />Transfer</button>}>
      <FormField label="Item" htmlFor="tr-item"><ItemSelect id="tr-item" value={sku} onChange={setSku} /></FormField>
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
        <FormField label="From" htmlFor="tr-from"><Select options={outletOptions()} value={from} onChange={(v) => v && changeFrom(v)} ariaLabel="From" /></FormField>
        <i className="ti ti-arrow-right mb-2.5 hidden text-lg text-muted sm:block" aria-hidden="true" />
        <FormField label="To" htmlFor="tr-to" error={err.to}>
          <Select options={outletOptions(from)} value={to} onChange={(v) => { if (v) { setTo(v); setErr((e) => ({ ...e, to: undefined })); } }} invalid={!!err.to} ariaLabel="To" />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Quantity" htmlFor="tr-qty" error={err.qty}>
          <input id="tr-qty" type="number" min={1} step={1} autoFocus className={`fld tabular-nums ${err.qty ? "is-invalid" : ""}`} placeholder="0" value={qty} onChange={(e) => { setQty(e.target.value); setErr((x) => ({ ...x, qty: undefined })); }} />
        </FormField>
        <FormField label="Note" small="(optional)" htmlFor="tr-note">
          <input id="tr-note" type="text" className="fld" maxLength={80} placeholder="e.g. Weekend demand" value={note} onChange={(e) => setNote(e.target.value)} />
        </FormField>
      </div>
      {it && (
        <p className={`rounded-2xl p-3 text-xs ${bad ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted"}`} role="status">
          {bad ? `Only ${have} units at ${outletName(from)}.`
            : ok ? <>{outletName(from)}: {have} → <b className="text-ink">{have - q}</b> · {outletName(to)}: {it.outlets[to] || 0} → <b className="text-ink">{(it.outlets[to] || 0) + q}</b></>
            : <>{outletName(from)} holds <b className="text-ink">{have}</b> units of this item.</>}
        </p>
      )}
    </DlgShell>
  );
}
