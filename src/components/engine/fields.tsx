/**
 * Engine form fields: rendering, reading and validation shared by EngineListPage (add/edit dialog) and SettingsPage.
 * React port of fieldHtml / readFields / validateFields from `M_modules_engine`.
 *
 *   const [raw, setRaw] = useState(() => toRaw(fields, record));        // raw control state (strings / booleans)
 *   <FieldControl field={f} id="mf-0" value={raw[f.name]} error={errors[f.name]} onChange={(v) => …} />
 *   const { ok, vals, errors } = validateFields(fields, raw);          // vals are typed (see readFields)
 *   if (!ok) focusFirstError(formElement);
 *
 * Field types: text | email | tel | url | number | money | date | time | select | textarea | switch | color | password.
 * Field options: name, label, required, options (["a"] or [["v","Label"]]), default, placeholder, hint, small, min, max
 * (number bound, or maxlength for text/textarea), step, rows, col: 2 (full row), validate(value, values) -> message.
 * Validation order (as in the original): required, email format, number/money range, then field.validate.
 * Select fields use FldSelect (Choices.js look), dates use the flatpickr-styled DatePicker ("YYYY-MM-DD" values).
 */
import type { ReactNode } from "react";
import FldSelect from "@/components/prime/FldSelect";
import { DatePicker } from "@/components/prime/DatePicker";
import { optPairs } from "./formLogic";
import type { Field } from "./types";


/** "YYYY-MM-DD" <-> local Date for the calendar. */
const toDate = (s: string): Date | null => (/^\d{4}-\d{2}-\d{2}/.test(s) ? new Date(s.slice(0, 10) + "T00:00:00") : null);
const fromDate = (d: Date | null): string => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : "");

/** Bordered row with a label, optional hint and a small switch (engine `switchRow`). */
export function SwitchRow({ id, label, hint, checked, onChange }: { id?: string; label: string; hint?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3">
      <div className="min-w-0">
        <p className="text-xs font-bold text-ink">{label}</p>
        {hint && <p className="text-[11px] text-muted">{hint}</p>}
      </div>
      <label className="sw sw-sm"><input type="checkbox" id={id} checked={checked} aria-label={label} onChange={(e) => onChange(e.target.checked)} /><span /></label>
    </div>
  );
}

interface FieldControlProps {
  field: Field;
  /** DOM id of the control (the original uses `mf-<i>` in dialogs and `sf-<section>-<field>` on settings pages). */
  id: string;
  value: string | boolean | undefined;
  error?: string;
  onChange: (value: string | boolean) => void;
}

/** One field in its `[data-field]` wrapper: label, control, hint, error. */
export function FieldControl({ field: f, id, value, error, onChange }: FieldControlProps) {
  const col = f.col === 2 ? "sm:col-span-2" : "";
  if (f.type === "switch") {
    return <div data-field className={col}><SwitchRow id={id} label={f.label} hint={f.hint} checked={!!value} onChange={onChange} /></div>;
  }
  const v = String(value ?? "");
  const bad = !!error;
  const inv = bad ? " is-invalid" : "";
  const common = { id, "data-f": f.name, "aria-invalid": bad } as const;
  let ctl: ReactNode;
  if (f.type === "textarea") {
    ctl = <textarea {...common} className={"fld" + inv} rows={f.rows || 3} maxLength={f.max || 500} placeholder={f.placeholder || ""} value={v} onChange={(e) => onChange(e.target.value)} />;
  } else if (f.type === "select") {
    ctl = (
      <FldSelect id={id} className={"fld" + inv} aria-label={f.label} aria-invalid={bad} value={v} onChange={(e) => onChange(e.target.value)}>
        {optPairs(f.options).map(([ov, ol]) => <option key={ov} value={ov}>{ol}</option>)}
      </FldSelect>
    );
  } else if (f.type === "color") {
    const c = v || "#c98a1b";
    ctl = (
      <div className="flex items-center gap-3">
        <input {...common} type="color" className={"cpick !size-9" + inv} value={c} onChange={(e) => onChange(e.target.value)} />
        <span className="text-xs text-muted">{c}</span>
      </div>
    );
  } else if (f.type === "money") {
    ctl = (
      <div className="fld-group">
        <span className="fld-pre">₹</span>
        <input {...common} type="number" min={f.min ?? 0} step="any" className={"fld has-pre tabular-nums" + inv} value={v} placeholder={f.placeholder || "0"} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  } else if (f.type === "date") {
    ctl = <DatePicker id={id} value={toDate(v)} onChange={(d) => onChange(fromDate(d))} placeholder={f.placeholder || ""} ariaLabel={f.label} invalid={bad} />;
  } else {
    const t = f.type || "text";
    const numeric = t === "number";
    ctl = (
      <input
        {...common} type={t} className={`fld ${numeric ? "tabular-nums" : ""}${inv}`} value={v} placeholder={f.placeholder || ""}
        min={numeric ? f.min : undefined} max={numeric ? f.max : undefined} step={numeric ? f.step ?? "any" : undefined}
        maxLength={!numeric && f.max ? f.max : undefined} autoComplete={t === "password" ? "new-password" : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  }
  return (
    <div data-field data-invalid={bad || undefined} className={col}>
      <label className="fld-label" htmlFor={id}>
        {f.label}{f.required && <> <span className="text-danger">*</span></>}{f.small && <> <small>{f.small}</small></>}
      </label>
      {ctl}
      {f.hint && <p className="fld-hint">{f.hint}</p>}
      {error && <p className="fld-error" role="alert">{error}</p>}
    </div>
  );
}
