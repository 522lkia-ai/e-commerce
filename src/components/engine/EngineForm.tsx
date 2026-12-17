"use no memo";
/**
 * EngineForm: the list engine's add/edit dialog (`#m-dlg`): `<form class="dlg-panel">` with an icon tile head,
 * a two-column field grid, Cancel + submit foot. Validates with the shared field rules and resolves typed values.
 *
 *   <EngineForm visible title="Add banner" sub="…" icon="ti-photo" tone="gold" wide fields={fields}
 *     initial={toRaw(fields, row, defaults)} submit="Create" onSubmit={(vals) => …} onCancel={() => …} />
 *
 * Mount it with a fresh `key` per opening so the raw state starts from `initial`.
 */
import { useRef, useState, type FormEvent } from "react";
import { Dialog as PrimeDialog } from "primereact/dialog";
import { IconTile } from "@/components/ui/Person";
import { FieldControl } from "./fields";
import { focusFirstError, validateFields, type FieldErrors, type RawValues } from "./formLogic";
import type { Field, Values } from "./types";

interface EngineFormProps {
  visible: boolean;
  title: string;
  sub?: string;
  icon: string;
  tone?: string;
  wide?: boolean;
  fields: Field[];
  initial: RawValues;
  submit: string;
  onSubmit: (vals: Values) => void;
  onCancel: () => void;
}

export default function EngineForm({ visible, title, sub, icon, tone = "gold", wide, fields, initial, submit, onSubmit, onCancel }: EngineFormProps) {
  const [raw, setRaw] = useState<RawValues>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);

  const set = (name: string, v: string | boolean) => {
    setRaw((r) => ({ ...r, [name]: v }));
    if (errors[name]) setErrors((e) => { const n = { ...e }; delete n[name]; return n; });
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    const res = validateFields(fields, raw);
    setErrors(res.errors);
    if (!res.ok) { focusFirstError(formRef.current); return; }
    onSubmit(res.vals);
  };

  return (
    <PrimeDialog
      unstyled visible={visible} onHide={onCancel} showHeader={false} modal dismissableMask draggable={false} resizable={false}
      transitionOptions={{ timeout: 250 }}
      onShow={() => formRef.current?.querySelector<HTMLElement>("input:not([type=checkbox]),select,textarea,.sel")?.focus()}
      pt={{ root: { className: "dlg", "aria-label": "Form" } as never, mask: { className: "dlg-mask" }, content: { className: "contents" } }}
    >
      <form ref={formRef} className="dlg-panel" noValidate onSubmit={send} style={{ width: `min(${wide ? 44 : 34}rem,calc(100vw - 1.5rem))` }}>
        <div className="dlg-head">
          <IconTile icon={icon} tone={tone} size="2.75rem" />
          <div className="min-w-0 flex-1">
            <p className="text-base font-extrabold text-ink">{title}</p>
            <p className="text-xs text-muted">{sub || ""}</p>
          </div>
          <button type="button" className="ibtn" aria-label="Close" onClick={onCancel}><i className="ti ti-x" /></button>
        </div>
        <div className="dlg-body">
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f, i) => <FieldControl key={f.name} field={f} id={`mf-${i}`} value={raw[f.name]} error={errors[f.name]} onChange={(v) => set(f.name, v)} />)}
          </div>
        </div>
        <div className="dlg-foot">
          <button type="button" className="btn-soft" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-check" />{submit}</button>
        </div>
      </form>
    </PrimeDialog>
  );
}
