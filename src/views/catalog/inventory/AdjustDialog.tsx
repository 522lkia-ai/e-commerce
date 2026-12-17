import { useState } from "react";
import { db, findItem, logMove, outletName, outletsTotal, save } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { Select } from "@/components/prime/Select";
import FormField from "@/components/ui/FormField";
import DlgShell from "./DlgShell";
import ItemSelect from "./ItemSelect";
import { outletOptions, setOutletStock } from "./data";

type Mode = "add" | "remove" | "set";
const REASON_FOR: Record<Mode, string> = { add: "receive", remove: "damage", set: "adjust" };
const REASONS = [{ value: "receive", label: "Stock received" }, { value: "adjust", label: "Recount / correction" }, { value: "damage", label: "Damaged or expired" }, { value: "return", label: "Customer return" }];
const DEFAULT_NOTE: Record<string, string> = { receive: "Stock received", adjust: "Manual correction", damage: "Damaged or expired", return: "Customer return" };
const MODES: [Mode, string, string][] = [["add", "ti-plus", "Add"], ["remove", "ti-minus", "Remove"], ["set", "ti-equal", "Set to"]];

interface Props { sku: string; outlet: string; onClose: () => void; onSaved: () => void }

export default function AdjustDialog({ sku: initialSku, outlet: initialOutlet, onClose, onSaved }: Props) {
  "use no memo"; // reads the mutable catalog store during render
  const [sku, setSku] = useState(initialSku);
  const [outlet, setOutlet] = useState(initialOutlet);
  const [reason, setReason] = useState("receive");
  const [mode, setMode] = useState<Mode>("add");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState<{ qty?: string; reason?: string }>({});

  const it = findItem(sku);
  const cur = it ? it.outlets[outlet] || 0 : 0;
  const q = Number(qty);
  const ok = qty !== "" && Number.isInteger(q) && q >= 0;
  const next = !ok ? cur : mode === "add" ? cur + q : mode === "remove" ? cur - q : q;
  const diff = next - cur;

  const submit = () => {
    setErr({});
    if (!it) return;
    const fail = (e: typeof err) => setErr(e);
    if (!ok) return fail({ qty: "Enter a whole number, 0 or more." });
    if ((mode === "add" || mode === "remove") && q < 1) return fail({ qty: "Enter at least 1 unit." });
    if (next < 0) return fail({ qty: `Only ${cur} units available here.` });
    if (diff === 0) return fail({ qty: "That is the current count. Nothing to change." });
    if ((reason === "receive" || reason === "return") && diff < 0) return fail({ reason: "Received or returned stock must increase the count." });
    if (reason === "damage" && diff > 0) return fail({ reason: "Damaged stock must reduce the count." });
    setOutletStock(it.sku, outlet, next);
    logMove({ type: reason, sku: it.sku, name: it.name, qty: diff, outlet, ref: "ADJ-" + String(db.movements.length + 40).padStart(3, "0"), note: note.trim() || DEFAULT_NOTE[reason] });
    if (!save()) notify.error("Storage is full, so this change will be lost on reload.");
    notify.success(`${it.name}${it.label ? " · " + it.label : ""}: ${cur} → ${next} at ${outletName(outlet)}`);
    onSaved();
  };

  const total = it ? outletsTotal(it.outlets) : 0;
  const bad = ok && next < 0;
  return (
    <DlgShell title="Adjust stock" subtitle="Correct a count, log damage or add a delivery." icon="ti-adjustments" tone="gold" onClose={onClose} onSubmit={submit}
      submit={<button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-check" />Save adjustment</button>}>
      <FormField label="Item" htmlFor="adj-item">
        <ItemSelect id="adj-item" value={sku} onChange={setSku} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Outlet" htmlFor="adj-outlet"><Select options={outletOptions()} value={outlet} onChange={(v) => v && setOutlet(v)} ariaLabel="Outlet" /></FormField>
        <FormField label="Reason" htmlFor="adj-reason" error={err.reason}>
          <Select options={REASONS} value={reason} onChange={(v) => { if (v) { setReason(v); setErr((e) => ({ ...e, reason: undefined })); } }} invalid={!!err.reason} ariaLabel="Reason" />
        </FormField>
      </div>
      <fieldset>
        <legend className="fld-label">What are you changing?</legend>
        <div className="grid grid-cols-3 gap-2">
          {MODES.map(([m, icon, text]) => (
            <label key={m} className="opt !justify-center !p-2.5 text-xs font-bold">
              <input type="radio" name="adj-mode" value={m} checked={mode === m} onChange={() => { setMode(m); setReason(REASON_FOR[m]); setErr((e) => ({ ...e, reason: undefined })); }} />
              <i className={`ti ${icon}`} />{text}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Quantity" htmlFor="adj-qty" error={err.qty}>
          <input id="adj-qty" type="number" min={0} step={1} autoFocus className={`fld tabular-nums ${err.qty ? "is-invalid" : ""}`} placeholder="0" value={qty} onChange={(e) => { setQty(e.target.value); setErr((x) => ({ ...x, qty: undefined })); }} />
        </FormField>
        <FormField label="Note" small="(optional)" htmlFor="adj-note">
          <input id="adj-note" type="text" className="fld" maxLength={80} placeholder="e.g. Cycle count" value={note} onChange={(e) => setNote(e.target.value)} />
        </FormField>
      </div>
      {it && (
        <p className={`rounded-2xl p-3 text-xs ${bad ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted"}`} role="status">
          {!ok ? <><b className="text-ink">{outletName(outlet)}</b> currently holds <b className="text-ink">{cur}</b> units. Enter a quantity to preview the change.</>
            : next < 0 ? `Only ${cur} units at ${outletName(outlet)}. You can’t remove ${q}.`
            : <><b className="text-ink">{outletName(outlet)}</b>: {cur} → <b className="text-ink">{next}</b> <span className={`${diff > 0 ? "text-emerald-700" : diff < 0 ? "text-orange-700" : ""} font-bold`}>({diff > 0 ? "+" : diff < 0 ? "−" : "±"}{Math.abs(diff)})</span> · all outlets {total} → <b className="text-ink">{total + diff}</b></>}
        </p>
      )}
    </DlgShell>
  );
}
