import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import Chip from "@/components/ui/Chip";
import Switch from "@/components/ui/Switch";
import { all_routes } from "@/routes/all_routes";
import { db, save, slug, uid, type Category } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { moneyShort } from "@/utils/format";
import type { CatRow } from "./model";

interface Handlers {
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onToggle: (c: Category, on: boolean) => void;
}

function SubChips({ r }: { r: CatRow }) {
  if (!r.subs.length) return <span className="text-[11px] text-muted">No sub categories yet</span>;
  return (
    <>
      {r.subs.slice(0, 3).map((x) => <span key={x.s.id} className={`tag ${x.s.status !== "active" ? "opacity-60" : ""}`}>{x.s.name}</span>)}
      {r.subs.length > 3 && <span className="tag">+{r.subs.length - 3}</span>}
    </>
  );
}

function CategoryCard({ r, h }: { r: CatRow; h: Handlers }) {
  const { c } = r;
  return (
    <article className={`oc oc-hover tone-${c.tone} flex flex-col p-5 ${c.status !== "active" ? "opacity-80" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="oc-ico !size-12 !text-xl"><i className={`ti ${c.icon}`} /></span>
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 truncate text-sm font-extrabold text-ink">{c.name}{c.featured && <span className="text-amber-500" title="Featured" aria-label="Featured">★</span>}</h3>
          <p className="mt-0.5 line-clamp-2 min-h-[2rem] text-[11px] leading-snug text-muted">{c.desc || "No description yet."}</p>
        </div>
        <Switch checked={c.status === "active"} onChange={(on) => h.onToggle(c, on)} label={`${c.name} visible on storefront`} />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="row-tint py-2"><dt className="text-[10px] text-muted">Products</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{r.products}</dd></div>
        <div className="row-tint py-2"><dt className="text-[10px] text-muted">Sub cats</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{r.subs.length}</dd></div>
        <div className="row-tint py-2"><dt className="text-[10px] text-muted">Revenue / mo</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{moneyShort(r.rev)}</dd></div>
      </dl>
      <div className="mt-3">
        <div className="flex justify-between text-[10px] text-muted"><span>Share of revenue</span><b className="text-ink">{r.share}%</b></div>
        <div className="track mt-1"><span style={{ width: `${Math.min(100, r.share * 2.2)}%` }} /></div>
      </div>
      <div className="mb-4 mt-3 flex flex-wrap gap-1"><SubChips r={r} /></div>
      <div className="mt-auto flex items-center gap-1 border-t border-line pt-3">
        <Link to={`${all_routes.products}?category=${c.id}`} className="btn-soft !px-2.5 !py-1.5 text-[11px]"><i className="ti ti-package" />Products</Link>
        <Link to={`${all_routes.subCategories}?category=${c.id}`} className="btn-soft !px-2.5 !py-1.5 text-[11px]"><i className="ti ti-category-2" />Subs</Link>
        <span className="ml-auto flex">
          <button type="button" className="ibtn" onClick={() => h.onEdit(c.id)} aria-label={`Edit ${c.name}`} title="Edit"><i className="ti ti-pencil" /></button>
          <button type="button" className="ibtn is-danger" onClick={() => h.onDelete(c.id)} aria-label={`Delete ${c.name}`} title="Delete"><i className="ti ti-trash" /></button>
        </span>
      </div>
    </article>
  );
}

function AddSubForm({ c, onAdded }: { c: Category; onAdded: () => void }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const id = `sub-${c.id}`;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = value.trim();
    const focus = () => document.getElementById(id)?.focus();
    if (name.length < 2) { setError("Enter a name."); focus(); return; }
    if (db.subs.some((s) => s.catId === c.id && s.name.toLowerCase() === name.toLowerCase())) { setError("Already exists."); focus(); return; }
    db.subs.push({ id: uid("sub"), catId: c.id, name, slug: slug(name), icon: c.icon, status: "active", desc: "", createdAt: new Date().toISOString() });
    save();
    notify.success(`Added “${name}” to ${c.name}`);
    setValue(""); setError("");
    onAdded();
    setTimeout(focus, 0);
  };
  return (
    <form className="mt-3 flex gap-2" onSubmit={submit} noValidate>
      <label className="sr-only" htmlFor={id}>New sub category in {c.name}</label>
      <div data-field>
        <input id={id} type="text" className={`fld fld-sm max-w-xs ${error ? "is-invalid" : ""}`} maxLength={40} placeholder="New sub category name…" value={value} onChange={(e) => { setValue(e.target.value); setError(""); }} />
        {error && <p className="fld-error" role="alert">{error}</p>}
      </div>
      <button type="submit" className="btn-soft"><i className="ti ti-plus" />Add</button>
    </form>
  );
}

function CategoryTreeRow({ r, open, onExpand, h, onAdded }: { r: CatRow; open: boolean; onExpand: () => void; h: Handlers; onAdded: () => void }) {
  const { c } = r;
  return (
    <li className={`tone-${c.tone} overflow-hidden rounded-2xl border border-line bg-surface`}>
      <div className="flex flex-wrap items-center gap-3 p-3">
        <button type="button" className="ibtn" aria-expanded={open} aria-label={`${open ? "Collapse" : "Expand"} ${c.name}`} onClick={onExpand}><i className={`ti ti-chevron-right transition-transform ${open ? "rotate-90" : ""}`} /></button>
        <span className="oc-ico !size-10"><i className={`ti ${c.icon}`} /></span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-sm font-extrabold text-ink">{c.name}{c.featured && <span className="text-xs text-amber-500" title="Featured" aria-label="Featured">★</span>}</p>
          <p className="text-[11px] text-muted">{r.products} products · {r.subs.length} sub categories · {moneyShort(r.rev)}/mo</p>
        </div>
        <Chip status={c.status} />
        <Switch checked={c.status === "active"} onChange={(on) => h.onToggle(c, on)} label={`${c.name} visible on storefront`} />
        <span className="flex">
          <button type="button" className="ibtn" onClick={() => h.onEdit(c.id)} aria-label={`Edit ${c.name}`}><i className="ti ti-pencil" /></button>
          <button type="button" className="ibtn is-danger" onClick={() => h.onDelete(c.id)} aria-label={`Delete ${c.name}`}><i className="ti ti-trash" /></button>
        </span>
      </div>
      {open && (
        <div className="border-t border-line bg-surface-2/60 px-3 py-3 sm:pl-16">
          <ul className="space-y-1.5">
            {r.subs.length ? r.subs.map((x) => (
              <li key={x.s.id} className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs transition hover:bg-surface">
                <i className={`ti ${x.s.icon || "ti-point"} text-base`} style={{ color: "var(--tone)" }} />
                <span className="flex-1 font-semibold text-ink">{x.s.name}</span><span className="text-muted">{x.n} products</span><Chip status={x.s.status} />
              </li>
            )) : <li className="px-3 py-2 text-xs text-muted">No sub categories yet.</li>}
          </ul>
          <AddSubForm c={c} onAdded={onAdded} />
        </div>
      )}
    </li>
  );
}

interface ListProps extends Handlers {
  rows: CatRow[];
  view: "cards" | "tree";
  open: Set<string>;
  onExpand: (id: string) => void;
  onChanged: () => void;
}

export default function CategoryList({ rows, view, open, onExpand, onChanged, ...h }: ListProps) {
  if (view === "cards") {
    return <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{rows.map((r) => <CategoryCard key={r.c.id} r={r} h={h} />)}</div>;
  }
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => <CategoryTreeRow key={r.c.id} r={r} open={open.has(r.c.id)} onExpand={() => onExpand(r.c.id)} h={h} onAdded={onChanged} />)}
    </ul>
  );
}
