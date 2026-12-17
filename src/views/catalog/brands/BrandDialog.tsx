import { useRef, useState } from "react";
import { Select } from "@/components/prime/Select";
import FormField from "@/components/ui/FormField";
import Switch from "@/components/ui/Switch";
import { COUNTRIES, brand, db, save, slug, uid } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { imageToDataUrl } from "@/utils/image";
import EditorDialog from "../taxonomy/EditorDialog";
import { STORAGE_FULL } from "../taxonomy/hooks";
import BrandLogo from "./BrandLogo";
import { GRADS, site } from "./model";

interface Props {
  /** Mounted only while open: `""` for a new brand, otherwise the id being edited. */
  editing: string;
  onClose: () => void;
  onSaved: () => void;
}

interface Form { name: string; web: string; country: string; year: string; desc: string; active: boolean; featured: boolean; grad: number; logo: string }
type Errors = { name?: string; year?: string };

function initial(id: string): Form {
  const b = id ? brand(id) : undefined;
  let grad = db.brands.length % GRADS.length;
  if (b) { const i = GRADS.findIndex((g) => g[0] === b.from); grad = i; }
  return {
    name: b ? b.name : "", web: b ? b.website : "", country: b ? b.country : "India", year: b ? String(b.founded || "") : "",
    desc: b ? b.desc : "", active: b ? b.status === "active" : true, featured: b ? !!b.featured : false, grad, logo: b ? b.logo || "" : "",
  };
}

/** Add / edit brand dialog with logo colour picker and optional logo upload. */
export default function BrandDialog({ editing, onClose, onSaved }: Props) {
  const [f, setF] = useState<Form>(() => initial(editing));
  const [errors, setErrors] = useState<Errors>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const current = editing ? brand(editing) : undefined;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  // an edited brand whose colours are not in the palette keeps its own pair
  const pair: [string, string] = f.grad >= 0 ? GRADS[f.grad] : [current?.from ?? GRADS[0][0], current?.to ?? GRADS[0][1]];
  const previewName = f.name.trim() || "Brand";

  const submit = () => {
    const name = f.name.trim();
    if (name.length < 2) { setErrors({ name: "Enter a brand name." }); nameRef.current?.focus(); return; }
    if (db.brands.some((b) => b.id !== editing && b.name.toLowerCase() === name.toLowerCase())) { setErrors({ name: "A brand with this name already exists." }); nameRef.current?.focus(); return; }
    if (f.year && (Number(f.year) < 1800 || Number(f.year) > new Date().getFullYear())) { setErrors({ year: "Enter a valid year." }); yearRef.current?.focus(); return; }
    const data = { name, slug: slug(name), website: site({ website: f.web.trim() }), country: f.country, founded: f.year ? Number(f.year) : 0, desc: f.desc.trim(), from: pair[0], to: pair[1], logo: f.logo, status: f.active ? "active" : "inactive", featured: f.featured };
    if (editing && current) Object.assign(current, data);
    else db.brands.push({ id: uid("br"), createdAt: new Date().toISOString(), ...data });
    if (!save()) notify.error(STORAGE_FULL);
    onClose();
    notify.success(editing ? `“${name}” updated` : `“${name}” added`);
    onSaved();
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    try { set("logo", await imageToDataUrl(file, 160)); } catch { notify.warn("That file could not be read as an image."); }
  };

  return (
    <EditorDialog
      visible
      onHide={onClose}
      onSubmit={submit}
      onShow={() => nameRef.current?.focus()}
      titleId="brand-dlg-title"
      title={current ? "Edit brand" : "Add brand"}
      subtitle={current ? `Update “${current.name}”.` : "Add a label to your catalogue."}
      saveLabel="Save brand"
      preview={<BrandLogo name={previewName} from={pair[0]} to={pair[1]} logo={f.logo} size="2.9rem" />}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Brand name" htmlFor="bd-name" required error={errors.name}>
          <input ref={nameRef} id="bd-name" type="text" className={`fld ${errors.name ? "is-invalid" : ""}`} maxLength={32} placeholder="e.g. Northwind" required value={f.name} onChange={(e) => { set("name", e.target.value); setErrors((x) => ({ ...x, name: undefined })); }} />
        </FormField>
        <FormField label="Website" htmlFor="bd-web">
          <div className="fld-group"><i className="ti ti-world fld-ico" /><input id="bd-web" type="text" className="fld has-ico" maxLength={60} placeholder="northwind.com" value={f.web} onChange={(e) => set("web", e.target.value)} /></div>
        </FormField>
        <FormField label="Country" htmlFor="bd-country">
          <Select ariaLabel="Country" value={f.country} onChange={(v) => v && set("country", v)} options={COUNTRIES.map((c) => ({ value: c, label: c }))} />
        </FormField>
        <FormField label="Founded" htmlFor="bd-year" error={errors.year}>
          <input ref={yearRef} id="bd-year" type="number" min={1800} max={2100} className={`fld tabular-nums ${errors.year ? "is-invalid" : ""}`} placeholder="2015" value={f.year} onChange={(e) => set("year", e.target.value)} />
        </FormField>
      </div>
      <FormField label="Description" htmlFor="bd-desc">
        <textarea id="bd-desc" className="fld" rows={2} maxLength={140} placeholder="One line about the brand." value={f.desc} onChange={(e) => set("desc", e.target.value)} />
      </FormField>
      <div>
        <span className="fld-label" id="bd-theme-label">Logo color</span>
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-labelledby="bd-theme-label">
          {GRADS.map((g, i) => (
            <button key={g[0]} type="button" role="radio" aria-checked={i === f.grad} aria-label={`Color ${i + 1}`} className="size-7 rounded-full transition hover:scale-110" onClick={() => set("grad", i)}
              style={{ background: `linear-gradient(135deg, ${g[0]}, ${g[1]})`, boxShadow: i === f.grad ? `0 0 0 2px var(--surface),0 0 0 4px ${g[0]}` : "inset 0 0 0 1px rgb(0 0 0/.15)" }} />
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3">
        <BrandLogo name={previewName} from={pair[0]} to={pair[1]} logo={f.logo} size="2.6rem" />
        <div className="min-w-0 flex-1"><p className="text-xs font-bold text-ink">Logo image <small className="font-normal text-muted">(optional)</small></p><p className="text-[11px] text-muted">Square PNG or JPG works best. It replaces the initials tile.</p></div>
        <label className="btn-soft cursor-pointer" htmlFor="bd-logo"><i className="ti ti-upload" />Upload</label>
        <input ref={fileRef} id="bd-logo" type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void upload(file); }} />
        {f.logo && <button type="button" className="btn-soft" onClick={() => set("logo", "")}>Remove</button>}
      </div>
      <ul className="divide-y divide-line rounded-2xl border border-line text-xs">
        <li className="flex items-center justify-between gap-3 p-3"><div><b className="text-ink">Active</b><p className="text-[11px] text-muted">Inactive brands are hidden from the storefront and the product form.</p></div><Switch checked={f.active} onChange={(v) => set("active", v)} label="Active" /></li>
        <li className="flex items-center justify-between gap-3 p-3"><div><b className="text-ink">Featured brand</b><p className="text-[11px] text-muted">Show it in the homepage brand strip.</p></div><Switch checked={f.featured} onChange={(v) => set("featured", v)} label="Featured brand" /></li>
      </ul>
    </EditorDialog>
  );
}
