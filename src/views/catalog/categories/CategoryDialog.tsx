import { useRef, useState } from "react";
import FormField from "@/components/ui/FormField";
import Switch from "@/components/ui/Switch";
import { CATEGORY_ICONS, TONES, TONE_HEX, cat, db, save, slug, uid } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import EditorDialog from "../taxonomy/EditorDialog";
import { STORAGE_FULL } from "../taxonomy/hooks";

interface Props {
  /** Mounted only while open: `""` for a new category, otherwise the id being edited. */
  editing: string;
  onClose: () => void;
  onSaved: () => void;
}

interface Form {
  name: string; slug: string; desc: string; active: boolean; menu: boolean; featured: boolean;
  seoTitle: string; seoDesc: string; icon: string; tone: string;
}

function initial(id: string): Form {
  const c = id ? cat(id) : undefined;
  return {
    name: c ? c.name : "", slug: c ? c.slug : "", desc: c ? c.desc : "",
    active: c ? c.status === "active" : true, menu: c ? c.menu !== false : true, featured: c ? !!c.featured : false,
    seoTitle: c ? c.seoTitle || "" : "", seoDesc: c ? c.seoDesc || "" : "",
    icon: c ? c.icon : CATEGORY_ICONS[db.categories.length % CATEGORY_ICONS.length],
    tone: c ? c.tone : TONES[db.categories.length % TONES.length],
  };
}

/** Add / edit category dialog with icon + accent color pickers. */
export default function CategoryDialog({ editing, onClose, onSaved }: Props) {
  const [f, setF] = useState<Form>(() => initial(editing));
  const [slugTouched, setSlugTouched] = useState(!!editing);
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const current = editing ? cat(editing) : undefined;

  const submit = () => {
    const name = f.name.trim();
    const fail = (m: string) => { setError(m); nameRef.current?.focus(); };
    if (name.length < 2) return fail("Enter a category name (at least 2 characters).");
    if (db.categories.some((c) => c.id !== editing && c.name.toLowerCase() === name.toLowerCase())) return fail("A category with this name already exists.");
    const data = {
      name, slug: slug(f.slug) || slug(name), desc: f.desc.trim(), icon: f.icon, tone: f.tone,
      status: f.active ? "active" : "inactive", menu: f.menu, featured: f.featured,
      seoTitle: f.seoTitle.trim(), seoDesc: f.seoDesc.trim(),
    };
    if (editing && current) {
      Object.assign(current, data);
      // products inherit the category's accent, so cards and thumbnails stay in step
      db.products.filter((p) => p.catId === editing).forEach((p) => {
        p.tone = data.tone;
        if (!p.image && !db.subs.some((s) => s.id === p.subId && s.icon)) p.icon = data.icon;
      });
    } else {
      db.categories.push({ id: uid("cat"), order: Math.max(-1, ...db.categories.map((c) => c.order)) + 1, createdAt: new Date().toISOString(), ...data });
    }
    if (!save()) notify.error(STORAGE_FULL);
    onClose();
    notify.success(editing ? `“${name}” updated` : `“${name}” added`);
    onSaved();
  };

  return (
    <EditorDialog
      visible
      onHide={onClose}
      onSubmit={submit}
      onShow={() => nameRef.current?.focus()}
      titleId="cat-dlg-title"
      title={current ? "Edit category" : "Add category"}
      subtitle={current ? `Update “${current.name}” and how it appears.` : "Create a department for your products."}
      saveLabel="Save category"
      preview={<span className={`oc-ico tone-${f.tone} !size-11 !text-xl`}><i className={`ti ${f.icon}`} /></span>}
    >
      <FormField label="Category name" htmlFor="cd-name" required error={error}>
        <input ref={nameRef} id="cd-name" type="text" className={`fld ${error ? "is-invalid" : ""}`} maxLength={40} placeholder="e.g. Home Audio" required value={f.name}
          onChange={(e) => { const v = e.target.value; setF((p) => ({ ...p, name: v, slug: slugTouched ? p.slug : slug(v) })); setError(""); }} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="URL handle" htmlFor="cd-slug">
          <input id="cd-slug" type="text" className="fld" maxLength={50} placeholder="home-audio" value={f.slug} onChange={(e) => { setSlugTouched(!!e.target.value); set("slug", e.target.value); }} />
        </FormField>
        <div>
          <span className="fld-label" id="tone-label">Accent color</span>
          <div className="tone-pick" role="radiogroup" aria-labelledby="tone-label">
            {TONES.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={t === f.tone} aria-label={t} className={t === f.tone ? "is-active" : ""} style={{ "--tone": TONE_HEX[t] } as React.CSSProperties} onClick={() => set("tone", t)} />
            ))}
          </div>
        </div>
      </div>
      <FormField label="Description" htmlFor="cd-desc">
        <textarea id="cd-desc" className="fld" rows={2} maxLength={140} placeholder="A short line shown on the category page." value={f.desc} onChange={(e) => set("desc", e.target.value)} />
      </FormField>
      <div>
        <span className="fld-label" id="icon-label">Icon</span>
        <div className="icon-pick" role="radiogroup" aria-labelledby="icon-label">
          {CATEGORY_ICONS.map((i) => (
            <button key={i} type="button" role="radio" aria-checked={i === f.icon} aria-label={i.replace("ti-", "").replace(/-/g, " ")} className={i === f.icon ? "is-active" : ""} onClick={() => set("icon", i)}><i className={`ti ${i}`} /></button>
          ))}
        </div>
      </div>
      <ul className="divide-y divide-line rounded-2xl border border-line text-xs">
        <li className="flex items-center justify-between gap-3 p-3"><div><b className="text-ink">Visible on storefront</b><p className="text-[11px] text-muted">Hidden categories stay in the admin only.</p></div><Switch checked={f.active} onChange={(v) => set("active", v)} label="Visible on storefront" /></li>
        <li className="flex items-center justify-between gap-3 p-3"><div><b className="text-ink">Show in main menu</b><p className="text-[11px] text-muted">Adds the category to the navigation bar.</p></div><Switch checked={f.menu} onChange={(v) => set("menu", v)} label="Show in main menu" /></li>
        <li className="flex items-center justify-between gap-3 p-3"><div><b className="text-ink">Featured category</b><p className="text-[11px] text-muted">Highlight it on the homepage.</p></div><Switch checked={f.featured} onChange={(v) => set("featured", v)} label="Featured category" /></li>
      </ul>
      <details className="rounded-2xl border border-line p-3 text-xs">
        <summary className="cursor-pointer font-bold text-ink">Search engine settings</summary>
        <div className="mt-3 space-y-3">
          <FormField label="Page title" htmlFor="cd-seo-title"><input id="cd-seo-title" type="text" className="fld" maxLength={70} placeholder="Defaults to the category name" value={f.seoTitle} onChange={(e) => set("seoTitle", e.target.value)} /></FormField>
          <FormField label="Meta description" htmlFor="cd-seo-desc"><textarea id="cd-seo-desc" className="fld" rows={2} maxLength={180} value={f.seoDesc} onChange={(e) => set("seoDesc", e.target.value)} /></FormField>
        </div>
      </details>
    </EditorDialog>
  );
}
