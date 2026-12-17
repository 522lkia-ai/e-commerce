"use no memo";
/**
 * FormDialog: React port of the shop engine's formDialog() modal form, also used for one-off prompts
 * (reject reason, assign courier, refund ...).
 *
 *   const [ask, formDialog] = useFormDialog();           // formDialog is a node: render it once in your page
 *   const vals = await ask({ title: "Reject order", icon: "ti-circle-x", submit: "Reject", danger: true,
 *     fields: [{ id: "reason", type: "textarea", label: "Reason", required: true }] }, { reason: "" });
 *   if (!vals) return;               // dismissed (Esc, backdrop, Cancel)
 *   vals.reason                      // string; number fields give number | null; switch fields give boolean
 *
 * ListPage exposes the same function as `api.form`, so list pages do not need the hook.
 *
 * Field `type`: text (default) | email | tel | url | number | password | textarea | select | switch | date | datetime-local | time | heading.
 * Field options: id, label, required, span (2 = full row; switch/textarea/heading always are), hint, placeholder, prefix, suffix,
 *   min, max, step, maxlength, upper (force upper-case display), rows, options (select: ["a", ["b", "Label B"], { value, label }] or a function returning that),
 *   emptyOption (select: when the value is empty, show the option whose value is "" (e.g. "None") as selected instead of the placeholder),
 *   show(vals) (hide the field while false; hidden fields are not validated), validate(value, vals) -> error message | void.
 * Spec options: title, sub, icon, tone, size ("sm" | "lg"), fields, note, submit (label), submitIcon, danger, validate(vals) -> { fieldId: message }.
 * `date` and `datetime-local` render the PrimeReact calendar (components/prime/DatePicker); datetime-local adds a 12-hour time row
 *   (the original's flatpickr enableTime) and keeps the value as "YYYY-MM-DDTHH:mm". The first field gets focus on open unless it is a date-time.
 * Validation (as in the original): required, number min/max, email format, then field.validate, then spec.validate.
 */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Select } from "@/components/prime/Select";
import { DatePicker, DateTimePicker } from "@/components/prime/DatePicker";
import Switch from "@/components/ui/Switch";
import Panel from "./list/Panel";

export type FieldType = "text" | "email" | "tel" | "url" | "number" | "password" | "textarea" | "select" | "switch" | "date" | "datetime-local" | "time" | "heading";
export type FieldOption = string | number | readonly [value: string | number, label: string] | { value: string | number; label: string };
export type FormValues = Record<string, string | number | boolean | null>;

export interface FormField {
  id: string;
  type?: FieldType;
  label: string;
  required?: boolean;
  span?: 1 | 2;
  hint?: string;
  placeholder?: string;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number | string;
  maxlength?: number;
  rows?: number;
  upper?: boolean;
  /** Select: show the "" option (e.g. "None") as selected while the value is empty. */
  emptyOption?: boolean;
  options?: FieldOption[] | (() => FieldOption[]);
  show?: (vals: FormValues) => boolean;
  validate?: (value: string | number | boolean | null, vals: FormValues) => string | void | null | undefined;
}

export interface FormPrompt {
  title: string;
  sub?: string;
  icon?: string;
  tone?: string;
  size?: "sm" | "lg";
  fields: FormField[] | (() => FormField[]);
  note?: ReactNode;
  submit?: string;
  submitIcon?: string;
  danger?: boolean;
  validate?: (vals: FormValues) => Record<string, string | undefined | void | null> | void | null;
}

const normOpts = (o: FormField["options"]): { value: string; label: string }[] =>
  (typeof o === "function" ? o() : o || []).map((x) => {
    if (Array.isArray(x)) return { value: String(x[0]), label: x[1] };
    if (typeof x === "object") { const y = x as { value: string | number; label: string }; return { value: String(y.value), label: y.label }; }
    return { value: String(x), label: String(x) };
  });

type Raw = Record<string, string | boolean>;
const toRaw = (fields: FormField[], initial: FormValues): Raw => {
  const raw: Raw = {};
  fields.forEach((f) => {
    if (f.type === "heading") return;
    const v = initial[f.id];
    raw[f.id] = f.type === "switch" ? !!v : v == null ? "" : String(v);
  });
  return raw;
};
const readValues = (fields: FormField[], raw: Raw): FormValues => {
  const out: FormValues = {};
  fields.forEach((f) => {
    if (f.type === "heading") return;
    const v = raw[f.id];
    out[f.id] = f.type === "switch" ? !!v : f.type === "number" ? (v === "" ? null : Number(v)) : String(v).trim();
  });
  return out;
};
/** "YYYY-MM-DD" <-> local Date for the PrimeReact calendar. */
const toDate = (s: string): Date | null => (/^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + "T00:00:00") : null);
const fromDate = (d: Date | null): string => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : "");
/** "YYYY-MM-DDTHH:mm" <-> local Date for the date-time picker. */
const toDateTime = (s: string): Date | null => (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) ? new Date(s) : null);
const fromDateTime = (d: Date | null): string => (d ? new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : "");

interface FormDialogProps {
  visible: boolean;
  spec: FormPrompt;
  /** Resolved field list (call spec.fields() once per open and pass the result). */
  fields: FormField[];
  initial?: FormValues;
  onSubmit: (vals: FormValues) => void;
  onCancel: () => void;
}

/** Controlled modal form. Most callers want useFormDialog() instead. */
export function FormDialog({ visible, spec, fields, initial = {}, onSubmit, onCancel }: FormDialogProps) {
  const [raw, setRaw] = useState<Raw>(() => toRaw(fields, initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const vals = readValues(fields, raw);
  const shown = (f: FormField) => !f.show || !!f.show(vals);

  const set = (id: string, v: string | boolean) => {
    setRaw((r) => ({ ...r, [id]: v }));
    if (errors[id]) setErrors((e) => { const n = { ...e }; delete n[id]; return n; });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    fields.forEach((f) => {
      if (f.type === "heading" || f.type === "switch" || !shown(f)) return;
      const v = vals[f.id];
      const isEmpty = v === "" || v === null || (typeof v === "number" && Number.isNaN(v));
      if (f.required && isEmpty) { errs[f.id] = "This field is required."; return; }
      if (isEmpty) return;
      if (f.type === "number" && typeof v === "number") {
        if (f.min != null && v < f.min) { errs[f.id] = `Enter ${f.min} or more.`; return; }
        if (f.max != null && v > f.max) { errs[f.id] = `Enter ${f.max} or less.`; return; }
      }
      if (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))) { errs[f.id] = "Enter a valid email address."; return; }
      if (f.validate) { const m = f.validate(v, vals); if (m) errs[f.id] = m; }
    });
    if (spec.validate) {
      const extra = spec.validate(vals) || {};
      Object.entries(extra).forEach(([id, m]) => { if (m) errs[id] = m; });
    }
    setErrors(errs);
    const first = fields.find((f) => errs[f.id]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[data-fid="${first.id}"] input:not([type=checkbox]), [data-fid="${first.id}"] textarea, [data-fid="${first.id}"] .sel`)?.focus();
      return;
    }
    onSubmit(vals);
  };

  const focusFirst = () => {
    const els = formRef.current?.querySelectorAll<HTMLElement>("input:not([type=checkbox]), textarea") ?? [];
    Array.from(els).find((el) => !el.closest("[data-datetime]"))?.focus();
  };

  return (
    <Panel visible={visible} onHide={onCancel} size={spec.size === "lg" ? "dlg-lg" : spec.size === "sm" ? "dlg-sm" : ""} label={spec.title}>
      <form ref={formRef} className="dlg-panel" noValidate onSubmit={submit}>
        <div className="dlg-head">
          <span className={`oc-ico tone-${spec.tone || "gold"}`}><i className={`ti ${spec.icon || "ti-pencil"}`} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-extrabold text-ink">{spec.title}</p>
            {spec.sub && <p className="text-xs text-muted">{spec.sub}</p>}
          </div>
          <button type="button" className="ibtn" aria-label="Close" onClick={onCancel}><i className="ti ti-x" /></button>
        </div>
        <div className="dlg-body">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => <FieldView key={f.id} f={f} raw={raw} error={errors[f.id]} hidden={!shown(f)} set={set} />)}
          </div>
          {spec.note && <p className="mt-4 rounded-xl bg-surface-2 p-3 text-xs text-muted">{spec.note}</p>}
        </div>
        <div className="dlg-foot">
          <button type="button" className="btn-soft" onClick={onCancel}>Cancel</button>
          <button type="submit" className={spec.danger ? "btn-danger" : "btn-primary !rounded-xl !px-3.5 !py-2"} ref={(el) => { if (el && !el.dataset.f) { el.dataset.f = "1"; setTimeout(focusFirst, 60); } }}>
            <i className={`ti ${spec.submitIcon || "ti-check"}`} />{spec.submit || "Save"}
          </button>
        </div>
      </form>
    </Panel>
  );
}

interface FieldViewProps {
  f: FormField;
  raw: Raw;
  error?: string;
  hidden: boolean;
  set: (id: string, v: string | boolean) => void;
}

function FieldView({ f, raw, error, hidden, set }: FieldViewProps) {
  const id = "ff-" + f.id;
  const type = f.type || "text";
  const v = raw[f.id];
  if (type === "heading") {
    return <p data-fid={f.id} className="border-b border-line pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wider text-muted sm:col-span-2" hidden={hidden}>{f.label}</p>;
  }
  const span = f.span === 2 || type === "switch" || type === "textarea" ? "sm:col-span-2" : "";
  if (type === "switch") {
    return (
      <div data-fid={f.id} hidden={hidden} className={`${span} flex items-center justify-between gap-3 rounded-2xl border border-line p-3`}>
        <div><b className="text-xs text-ink">{f.label}</b>{f.hint && <p className="text-[11px] text-muted">{f.hint}</p>}</div>
        <Switch checked={!!v} label={f.label} onChange={(on) => set(f.id, on)} />
      </div>
    );
  }
  const bad = !!error;
  const val = String(v ?? "");
  let input: ReactNode;
  if (type === "select") {
    const opts = normOpts(f.options);
    const blank = f.emptyOption ? opts.find((o) => o.value === "") : undefined;
    input = <Select options={opts} value={val === "" ? (blank ? "" : null) : val} onChange={(x) => set(f.id, x == null ? "" : String(x))} ariaLabel={f.label} invalid={bad} placeholder={f.placeholder || blank?.label || "Select"} />;
  } else if (type === "textarea") {
    input = <textarea id={id} className={`fld ${bad ? "is-invalid" : ""}`} rows={f.rows || 3} maxLength={f.max || 400} placeholder={f.placeholder || ""} value={val} onChange={(e) => set(f.id, e.target.value)} aria-invalid={bad} />;
  } else if (type === "date") {
    input = <DatePicker id={id} value={toDate(val)} onChange={(d) => set(f.id, fromDate(d))} dateFormat="dd M yy" placeholder={f.placeholder || "Select date"} ariaLabel={f.label} className={bad ? "is-invalid" : ""} />;
  } else if (type === "datetime-local") {
    input = <DateTimePicker id={id} value={toDateTime(val)} onChange={(d) => set(f.id, fromDateTime(d))} ariaLabel={f.label} invalid={bad} />;
  } else {
    const t = type;
    const style: CSSProperties | undefined = f.upper ? { textTransform: "uppercase" } : undefined;
    const el = (
      <input
        id={id} type={t} autoComplete="off" value={val} placeholder={f.placeholder || ""} style={style}
        className={`fld ${t === "number" ? "tabular-nums" : ""} ${f.prefix ? "has-pre" : ""} ${f.suffix ? "has-suf" : ""} ${bad ? "is-invalid" : ""}`}
        min={f.min} max={t === "number" ? f.max : undefined} step={f.step ?? (t === "number" ? "any" : undefined)} maxLength={f.maxlength}
        aria-invalid={bad} onChange={(e) => set(f.id, e.target.value)}
      />
    );
    input = f.prefix || f.suffix
      ? <div className="fld-group">{f.prefix && <span className="fld-pre">{f.prefix}</span>}{el}{f.suffix && <span className="fld-suf">{f.suffix}</span>}</div>
      : el;
  }
  return (
    <div data-field data-fid={f.id} data-datetime={type === "datetime-local" || undefined} hidden={hidden} className={span}>
      <label className="fld-label" htmlFor={id}>{f.label}{f.required && <> <span className="text-danger">*</span></>}</label>
      {input}
      {f.hint && <p className="fld-hint">{f.hint}</p>}
      {error && <p className="fld-error" role="alert">{error}</p>}
    </div>
  );
}

interface Open { spec: FormPrompt; fields: FormField[]; initial: FormValues; resolve: (v: FormValues | null) => void; open: boolean; n: number }

/**
 * Promise-style form prompt. Returns `[ask, node]`: render `node` once in your component tree, then
 * `const vals = await ask(spec, initial)` resolves to the values on submit, or null when dismissed.
 */
export function useFormDialog(): readonly [ask: (spec: FormPrompt, initial?: FormValues) => Promise<FormValues | null>, node: ReactNode] {
  const [cur, setCur] = useState<Open | null>(null);
  const seq = useRef(0);
  const resolveRef = useRef<((v: FormValues | null) => void) | null>(null);

  const ask = useCallback((spec: FormPrompt, initial: FormValues = {}) => new Promise<FormValues | null>((resolve) => {
    resolveRef.current?.(null);
    resolveRef.current = resolve;
    const fields = typeof spec.fields === "function" ? spec.fields() : spec.fields;
    setCur({ spec, fields, initial, resolve, open: true, n: ++seq.current });
  }), []);

  const finish = (v: FormValues | null) => {
    resolveRef.current?.(v);
    resolveRef.current = null;
    setCur((c) => (c ? { ...c, open: false } : c));
  };
  useEffect(() => () => { resolveRef.current?.(null); }, []);

  const node = cur
    ? <FormDialog key={cur.n} visible={cur.open} spec={cur.spec} fields={cur.fields} initial={cur.initial} onSubmit={finish} onCancel={() => finish(null)} />
    : null;
  return [ask, node] as const;
}
