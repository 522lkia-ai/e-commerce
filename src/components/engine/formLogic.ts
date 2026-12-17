/**
 * Engine form logic (no JSX): raw state, reading, validation and focus helpers used by FieldControl,
 * EngineForm and SettingsPage. React port of readFields / validateFields from `M_modules_engine`; see fields.tsx.
 */
import type { Field, FieldOptions, FieldValue, Values } from "./types";

/** Raw control state: switches hold booleans, every other control its input text. */
export type RawValues = Record<string, string | boolean>;
export type FieldErrors = Record<string, string>;

export const optPairs = (o: FieldOptions | undefined): [string, string][] =>
  (o || []).map((x) => (typeof x === "string" ? [x, x] : [x[0], x[1]]));

/** Initial raw state from a record (edit), or from `defaults` then `field.default` (add / settings). */
export function toRaw(fields: Field[], source: object | null | undefined, defaults?: object): RawValues {
  const src = (source || {}) as Record<string, unknown>;
  const def = (defaults || {}) as Record<string, unknown>;
  const raw: RawValues = {};
  fields.forEach((f) => {
    const v = src[f.name] ?? def[f.name] ?? f.default ?? (f.type === "switch" ? false : "");
    raw[f.name] = f.type === "switch" ? !!v : String(v ?? "");
    // a native <select> shows its first option when the value matches none, and the form then reads that option
    if (f.type === "select") { const o = optPairs(f.options); if (o.length && !o.some(([ov]) => ov === raw[f.name])) raw[f.name] = o[0][0]; }
  });
  return raw;
}

/** Typed values: switch -> boolean, number/money -> number ("" when empty), others -> trimmed string. */
export function readFields(fields: Field[], raw: RawValues): Values {
  const out: Values = {};
  fields.forEach((f) => {
    const v = raw[f.name];
    if (f.type === "switch") out[f.name] = !!v;
    else if (f.type === "number" || f.type === "money") out[f.name] = v === "" || v == null ? "" : Number(v);
    else out[f.name] = String(v ?? "").trim();
  });
  return out;
}

/** One field's error message ("" when valid). */
export function fieldError(f: Field, v: FieldValue, vals: Values): string {
  if (f.type === "switch") return "";
  if (f.required && (v === "" || v == null)) return `${f.label} is required.`;
  if (v !== "" && f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))) return "Enter a valid email address.";
  if (v !== "" && (f.type === "number" || f.type === "money")) {
    const n = Number(v);
    if (Number.isNaN(n) || (f.min != null && n < f.min) || (f.max != null && n > f.max) || (f.type === "money" && n < 0)) {
      return f.min != null && f.max != null ? `Enter a value between ${f.min} and ${f.max}.` : "Enter a valid amount.";
    }
  }
  return (f.validate && f.validate(v, vals)) || "";
}

export function validateFields(fields: Field[], raw: RawValues): { ok: boolean; vals: Values; errors: FieldErrors } {
  const vals = readFields(fields, raw);
  const errors: FieldErrors = {};
  fields.forEach((f) => { const m = fieldError(f, vals[f.name], vals); if (m) errors[f.name] = m; });
  return { ok: !Object.keys(errors).length, vals, errors };
}

/** Scrolls to and focuses the first invalid control inside `root` (after React has painted the errors). */
export function focusFirstError(root: HTMLElement | null): void {
  requestAnimationFrame(() => {
    const bad = root?.querySelector<HTMLElement>("[data-field][data-invalid] :is(input:not([type=checkbox]),textarea,.sel)");
    if (!bad) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bad.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    bad.focus({ preventScroll: true });
  });
}
