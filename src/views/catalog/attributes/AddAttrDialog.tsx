import { useRef, useState, type FormEvent } from "react";
import { db, slug, type Attribute } from "@/core/data/catalog";
import PanelDialog from "../panel/PanelDialog";
import { persist, toast } from "../panel/toast";
import { addValues, ATTR_ICONS, parseValues } from "./helpers";

interface Props {
  visible: boolean;
  onHide: () => void;
  onCreated: (id: string) => void;
}

const TYPE_OPTS = [
  { v: "button", tone: "sky", icon: "ti-rectangle", title: "Buttons", hint: "Size, pack" },
  { v: "swatch", tone: "clay", icon: "ti-palette", title: "Swatches", hint: "Color" },
  { v: "dropdown", tone: "plum", icon: "ti-selector", title: "Dropdown", hint: "Long lists" },
];

/** Form body; mounted only while the dialog is open so its state resets on every open. */
function AddAttrForm({ onHide, onCreated }: Omit<Props, "visible">) {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  const nameRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState("button");
  const [values, setValues] = useState("");
  const [icon, setIcon] = useState(ATTR_ICONS[db.attributes.length % ATTR_ICONS.length]);
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) { setError("Enter an attribute name."); nameRef.current?.focus(); return; }
    if (db.attributes.some((a) => a.name.toLowerCase() === n.toLowerCase())) { setError("An attribute with this name already exists."); nameRef.current?.focus(); return; }
    let id = "attr-" + (slug(n) || "option");
    let k = 2;
    while (db.attributes.some((a) => a.id === id)) id = `attr-${slug(n)}-${k++}`;
    const a: Attribute = { id, name: n, type, icon, variants: true, filterable: true, visible: true, required: false, values: [] };
    addValues(a, parseValues(values));
    db.attributes.push(a);
    persist();
    onHide();
    toast(`“${n}” created`);
    onCreated(id);
  };

  return (
    <form className="dlg-panel" onSubmit={submit} noValidate>
      <div className="dlg-head">
        <span className="oc-ico tone-gold !size-11 !text-xl"><i className={`ti ${icon}`} /></span>
        <div className="min-w-0 flex-1"><p className="text-base font-extrabold text-ink">Add attribute</p><p className="text-xs text-muted">Name it, choose how shoppers pick it, and seed a few values.</p></div>
        <button type="button" className="ibtn" onClick={onHide} aria-label="Close"><i className="ti ti-x" /></button>
      </div>
      <div className="dlg-body space-y-4">
        <div data-field>
          <label className="fld-label" htmlFor="ad-name">Attribute name <span className="text-danger">*</span></label>
          <input ref={nameRef} id="ad-name" type="text" className={`fld ${error ? "is-invalid" : ""}`} maxLength={30} placeholder="e.g. Fabric" required autoFocus value={name} onChange={(e) => { setName(e.target.value); setError(""); }} />
          {error && <p className="fld-error" role="alert">{error}</p>}
        </div>
        <fieldset>
          <legend className="fld-label">How shoppers choose it</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {TYPE_OPTS.map((o) => (
              <label key={o.v} className="opt">
                <input type="radio" name="ad-type" value={o.v} checked={type === o.v} onChange={() => setType(o.v)} />
                <span className={`oc-ico tone-${o.tone} !size-8 !text-sm`}><i className={`ti ${o.icon}`} /></span>
                <span><b className="block text-xs text-ink">{o.title}</b><span className="text-[11px] text-muted">{o.hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <div data-field>
          <label className="fld-label" htmlFor="ad-values">Values <small>(comma separated)</small></label>
          <textarea id="ad-values" className="fld" rows={2} placeholder="Cotton, Linen, Wool" value={values} onChange={(e) => setValues(e.target.value)} />
        </div>
        <div>
          <span className="fld-label" id="ad-icon-label">Icon</span>
          <div className="icon-pick" role="radiogroup" aria-labelledby="ad-icon-label">
            {ATTR_ICONS.map((i) => (
              <button key={i} type="button" role="radio" aria-checked={i === icon} aria-label={i.replace("ti-", "").replace(/-/g, " ")} className={i === icon ? "is-active" : ""} onClick={() => setIcon(i)}><i className={`ti ${i}`} /></button>
            ))}
          </div>
        </div>
      </div>
      <div className="dlg-foot">
        <button type="button" className="btn-soft" onClick={onHide}>Cancel</button>
        <button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-check" />Create attribute</button>
      </div>
    </form>
  );
}

export default function AddAttrDialog({ visible, onHide, onCreated }: Props) {
  return (
    <PanelDialog visible={visible} onHide={onHide}>
      {visible && <AddAttrForm onHide={onHide} onCreated={onCreated} />}
    </PanelDialog>
  );
}
