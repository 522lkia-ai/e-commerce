import { useRef, useState } from "react";
import { Select } from "@/components/prime/Select";
import FormField from "@/components/ui/FormField";
import Switch from "@/components/ui/Switch";
import { CATEGORY_ICONS, cat, db, save, slug, sub, uid } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import EditorDialog from "../taxonomy/EditorDialog";
import { STORAGE_FULL } from "../taxonomy/hooks";

interface Props {
  /** Mounted only while open: `""` for a new sub category, otherwise the id being edited. */
  editing: string;
  /** Parent preselected for a new sub category (the active parent filter). */
  defaultParent: string;
  onClose: () => void;
  onSaved: () => void;
}

interface Form { name: string; parent: string; slug: string; desc: string; active: boolean; icon: string }

function initial(id: string, defaultParent: string): Form {
  const s = id ? sub(id) : undefined;
  const parent = s ? s.catId : defaultParent || db.categories[0]?.id || "";
  return {
    name: s ? s.name : "", parent, slug: s ? s.slug : "", desc: s ? s.desc || "" : "", active: s ? s.status === "active" : true,
    icon: s ? s.icon || CATEGORY_ICONS[0] : cat(parent)?.icon || CATEGORY_ICONS[0],
  };
}

/** Add / edit sub category dialog. */
export default function SubDialog({ editing, defaultParent, onClose, onSaved }: Props) {
  const [f, setF] = useState<Form>(() => initial(editing, defaultParent));
  const [slugTouched, setSlugTouched] = useState(!!editing);
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const current = editing ? sub(editing) : undefined;
  const parent = cat(f.parent);

  const submit = () => {
    const name = f.name.trim();
    const fail = (m: string) => { setError(m); nameRef.current?.focus(); };
    if (name.length < 2) return fail("Enter a name (at least 2 characters).");
    if (db.subs.some((s) => s.id !== editing && s.catId === f.parent && s.name.toLowerCase() === name.toLowerCase())) return fail(`“${parent?.name}” already has this sub category.`);
    const data = { name, catId: f.parent, slug: slug(f.slug) || slug(name), desc: f.desc.trim(), icon: f.icon, status: f.active ? "active" : "inactive" };
    if (editing && current) {
      if (current.catId !== f.parent) db.products.filter((p) => p.subId === current.id).forEach((p) => { p.catId = f.parent; p.tone = parent?.tone ?? p.tone; });
      Object.assign(current, data);
    } else {
      db.subs.push({ id: uid("sub"), createdAt: new Date().toISOString(), ...data });
    }
    if (!save()) notify.error(STORAGE_FULL);
    onClose();
    notify.success(editing ? `“${name}” updated` : `“${name}” added to ${parent?.name}`);
    onSaved();
  };

  return (
    <EditorDialog
      visible
      onHide={onClose}
      onSubmit={submit}
      onShow={() => nameRef.current?.focus()}
      titleId="sub-dlg-title"
      title={current ? "Edit sub category" : "Add sub category"}
      subtitle={current ? `Update “${current.name}”.` : "Create a shelf inside a category."}
      saveLabel="Save sub category"
      preview={<span className={`oc-ico tone-${parent ? parent.tone : "gold"} !size-11 !text-xl`}><i className={`ti ${f.icon}`} /></span>}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Name" htmlFor="sd-name" required error={error}>
          <input ref={nameRef} id="sd-name" type="text" className={`fld ${error ? "is-invalid" : ""}`} maxLength={40} placeholder="e.g. Studio Monitors" required value={f.name}
            onChange={(e) => { const v = e.target.value; setF((p) => ({ ...p, name: v, slug: slugTouched ? p.slug : slug(v) })); setError(""); }} />
        </FormField>
        <FormField label="Parent category" htmlFor="sd-parent" required>
          <Select ariaLabel="Parent category" value={f.parent} onChange={(v) => v && set("parent", v)} options={db.categories.map((c) => ({ value: c.id, label: c.name }))} />
        </FormField>
      </div>
      <FormField label="URL handle" htmlFor="sd-slug">
        <input id="sd-slug" type="text" className="fld" maxLength={50} placeholder="studio-monitors" value={f.slug} onChange={(e) => { setSlugTouched(!!e.target.value); set("slug", e.target.value); }} />
      </FormField>
      <FormField label="Description" htmlFor="sd-desc">
        <textarea id="sd-desc" className="fld" rows={2} maxLength={140} placeholder="Optional. Shown at the top of the shelf." value={f.desc} onChange={(e) => set("desc", e.target.value)} />
      </FormField>
      <div>
        <span className="fld-label" id="sd-icon-label">Icon</span>
        <div className="icon-pick" role="radiogroup" aria-labelledby="sd-icon-label">
          {CATEGORY_ICONS.map((i) => (
            <button key={i} type="button" role="radio" aria-checked={i === f.icon} aria-label={i.replace("ti-", "").replace(/-/g, " ")} className={i === f.icon ? "is-active" : ""} onClick={() => set("icon", i)}><i className={`ti ${i}`} /></button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3 text-xs">
        <div><b className="text-ink">Active</b><p className="text-[11px] text-muted">Inactive sub categories are hidden from the storefront and product form.</p></div>
        <Switch checked={f.active} onChange={(v) => set("active", v)} label="Active" />
      </div>
    </EditorDialog>
  );
}
