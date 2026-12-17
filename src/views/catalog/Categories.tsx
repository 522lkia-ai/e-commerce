import { useReducer, useState } from "react";
import { Link } from "react-router-dom";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { all_routes } from "@/routes/all_routes";
import { cat, db, save, subsOf, type Category } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { num, pct } from "@/utils/format";
import ModuleHero from "@/components/module/ModuleHero";
import { useDebounced, useStoredView } from "./taxonomy/hooks";
import CategoryAside from "./categories/CategoryAside";
import CategoryDialog from "./categories/CategoryDialog";
import CategoryList from "./categories/CategoryList";
import { categoryRows, visibleCategories, type CatSort, type CatStatus } from "./categories/model";
import FldSelect from "@/components/prime/FldSelect";

function kpis(all: ReturnType<typeof categoryRows>): Kpi[] {
  const subs = db.subs.length;
  const visible = all.filter((r) => r.c.status === "active").length;
  const withProducts = all.filter((r) => r.products).length;
  const prodTotal = all.reduce((s, r) => s + r.products, 0);
  return [
    { label: "Categories", value: all.length, icon: "ti-category", tone: "gold", delta: `${all.filter((r) => r.c.featured).length} featured`, deltaIcon: "ti-star", trend: [6, 7, 7, 8, 8, 9, 10], note: "Top-level departments" },
    { label: "Visible on store", value: visible, icon: "ti-eye", tone: "sage", delta: pct(visible, all.length) + "%", trend: [5, 6, 7, 7, 8, 8, 9], note: `${all.length - visible} hidden from shoppers` },
    { label: "Sub categories", value: subs, icon: "ti-category-2", tone: "sky", delta: `${(subs / (all.length || 1)).toFixed(1)} per category`, deltaTone: "chip-sky", trend: [18, 20, 22, 24, 25, 27, 28], note: `${db.subs.filter((s) => s.status !== "active").length} inactive` },
    { label: "Avg. products each", value: prodTotal / (withProducts || 1), decimals: 1, icon: "ti-package", tone: "plum", delta: `${all.length - withProducts} empty`, deltaTone: all.length - withProducts ? "chip-gold" : "chip-up", trend: [2.4, 2.6, 2.8, 2.9, 3, 3.1, 3.1], note: `${num(prodTotal)} products across ${withProducts} categories` },
  ];
}

/** Categories: card and tree views, add / edit dialog, inline sub-category creation, structure insights. */
export default function Categories() {
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<CatStatus>("all");
  const [sort, setSort] = useState<CatSort>("order");
  const [view, setView] = useStoredView<"cards" | "tree">("catalog:categories:view", ["cards", "tree"], "cards");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const dq = useDebounced(q);

  const all = categoryRows(version);
  const list = visibleCategories(all, dq, status, sort);

  const remove = async (id: string) => {
    const c = cat(id);
    if (!c) return;
    const n = db.products.filter((p) => p.catId === id).length, subs = subsOf(id);
    if (n) { notify.warn(`“${c.name}” still has ${n} product${n === 1 ? "" : "s"}. Move or delete them first.`); return; }
    const ok = await confirmBox({ title: `Delete “${c.name}”?`, message: subs.length ? `Its ${subs.length} sub categor${subs.length === 1 ? "y" : "ies"} will be deleted too. This can’t be undone.` : "This can’t be undone.", confirm: "Delete category" });
    if (!ok) return;
    db.categories = db.categories.filter((x) => x.id !== id);
    db.subs = db.subs.filter((s) => s.catId !== id);
    save();
    notify.error(`“${c.name}” deleted`);
    bump();
  };
  const toggle = (c: Category, on: boolean) => {
    c.status = on ? "active" : "inactive";
    save();
    (on ? notify.success : notify.info)(`“${c.name}” is now ${on ? "visible on" : "hidden from"} the storefront`);
    bump();
  };
  const expand = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <>
      <ModuleHero
        group="catalog" groupTo="products" current="categories" icon="ti-category" crumb="Categories" title="Product Categories"
        description="Organise your catalogue into top-level departments. Control what shows in the storefront menu, and see how each category performs."
        actions={<>
          <Link to={all_routes.subCategories} className="btn-soft"><i className="ti ti-category-2" />Sub categories</Link>
          <button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={() => setEditing("")}><i className="ti ti-plus" />Add category</button>
        </>}
      />
      <KpiCards items={kpis(all)} />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="oc rise rise-1 min-w-0" aria-label="Category list">
          <div className="space-y-3 p-4 sm:p-5">
            <div className="tb">
              <div className="sfld"><i className="ti ti-search" /><input id="q" type="search" className="fld" placeholder="Search categories…" aria-label="Search categories" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <FldSelect className="fld fld-sm !w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as CatStatus)}>
                <option value="all">All categories</option><option value="active">Visible</option><option value="inactive">Hidden</option><option value="featured">Featured</option><option value="empty">Empty (no products)</option>
              </FldSelect>
              <FldSelect className="fld fld-sm !w-auto" aria-label="Sort categories" value={sort} onChange={(e) => setSort(e.target.value as CatSort)}>
                <option value="order">Store order</option><option value="name">Name A–Z</option><option value="products">Most products</option><option value="revenue">Highest revenue</option><option value="new">Newest first</option>
              </FldSelect>
              <div className="ml-auto flex items-center gap-2">
                <span className="hidden text-xs text-muted sm:inline" aria-live="polite">{list.length} of {all.length}</span>
                <div className="view-toggle" role="group" aria-label="Layout">
                  <button type="button" className={view === "cards" ? "is-active" : ""} aria-pressed={view === "cards"} aria-label="Card view" title="Card view" onClick={() => setView("cards")}><i className="ti ti-layout-grid" /></button>
                  <button type="button" className={view === "tree" ? "is-active" : ""} aria-pressed={view === "tree"} aria-label="Tree view" title="Tree view" onClick={() => setView("tree")}><i className="ti ti-list-tree" /></button>
                </div>
              </div>
            </div>
          </div>
          <div className="px-4 pb-5 sm:px-5">
            {list.length ? (
              <CategoryList rows={list} view={view} open={open} onExpand={expand} onChanged={bump} onEdit={setEditing} onDelete={remove} onToggle={toggle} />
            ) : (
              <Empty icon="ti-category" title="No categories found" text={q || status !== "all" ? "Try a different search or filter." : "Create your first category to start organising products."}
                action={<button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => setEditing("")}><i className="ti ti-plus" />Add category</button>} />
            )}
          </div>
        </section>
        <CategoryAside rows={all} onEdit={setEditing} />
      </div>
      {editing !== null && <CategoryDialog editing={editing} onClose={() => setEditing(null)} onSaved={bump} />}
    </>
  );
}
