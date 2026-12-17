import { useEffect, useReducer, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import BulkBar from "@/components/ui/BulkBar";
import Pager from "@/components/ui/Pager";
import Switch from "@/components/ui/Switch";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { useSelection } from "@/hooks/useSelection";
import { all_routes } from "@/routes/all_routes";
import { cat, db, save, sub } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { fmtDate, pct } from "@/utils/format";
import ModuleHero from "@/components/module/ModuleHero";
import { useDebounced } from "./taxonomy/hooks";
import SubDialog from "./subcategories/SubDialog";
import { categoriesSnapshot, filterSubs, subRows, type SubRow, type SubSort, type SubStatus } from "./subcategories/model";
import FldSelect from "@/components/prime/FldSelect";

function kpis(all: SubRow[]): Kpi[] {
  const active = all.filter((r) => r.s.status === "active").length, empty = all.filter((r) => !r.n).length;
  const parents = new Set(all.map((r) => r.s.catId)).size;
  return [
    { label: "Sub categories", value: all.length, icon: "ti-category-2", tone: "gold", delta: `${db.categories.length} parents`, deltaTone: "chip-sky", trend: [16, 18, 20, 22, 24, 25, 27], note: "Across all categories" },
    { label: "Active", value: active, icon: "ti-circle-check", tone: "sage", delta: pct(active, all.length) + "%", trend: [14, 16, 18, 20, 22, 23, 25], note: `${all.length - active} inactive` },
    { label: "Avg. per category", value: all.length / (parents || 1), decimals: 1, icon: "ti-chart-bar", tone: "sky", delta: `${parents} in use`, deltaTone: "chip-sky", trend: [2.1, 2.3, 2.5, 2.6, 2.7, 2.8, 2.9], note: "Sub categories per parent" },
    { label: "Empty shelves", value: empty, icon: "ti-package-off", tone: "clay", delta: empty ? "Needs products" : "All stocked", deltaTone: empty ? "chip-gold" : "chip-up", trend: [1, 2, 2, 3, 3, 4, 4], note: "No products assigned yet" },
  ];
}

/** Sub Categories: parent filter, sortable table, bulk move / activate / delete, add / edit dialog. */
export default function SubCategories() {
  const [params, setParams] = useSearchParams();
  const [version, bump] = useReducer((x: number) => x + 1, 0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<SubStatus>("all");
  const [sort, setSort] = useState<SubSort>("name");
  const [parent, setParent] = useState(() => { const c = params.get("category"); return c && db.categories.some((x) => x.id === c) ? c : ""; });
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const [editing, setEditing] = useState<string | null>(null);
  const selection = useSelection();
  const dq = useDebounced(q);

  const all = subRows(version);
  const categories = categoriesSnapshot(version);
  const list = filterSubs(all, dq, status, parent, sort);
  const pages = Math.max(1, Math.ceil(list.length / per));
  const cur = Math.min(page, pages);
  const slice = list.slice((cur - 1) * per, cur * per);
  const pageIds = slice.map((r) => r.s.id);
  const allOn = pageIds.length > 0 && pageIds.every((id) => selection.has(id));
  const someOn = pageIds.some((id) => selection.has(id));

  useEffect(() => { setPage(1); }, [dq, status, sort, parent]);
  useEffect(() => { selection.prune(db.subs.map((s) => s.id)); });
  useEffect(() => {
    if ((params.get("category") ?? "") === parent) return;
    setParams((p) => { const n = new URLSearchParams(p); if (parent) n.set("category", parent); else n.delete("category"); return n; }, { replace: true });
  }, [parent, params, setParams]);

  const removeSubs = async (ids: string[]): Promise<boolean> => {
    const withProducts = ids.filter((id) => db.products.some((p) => p.subId === id));
    if (withProducts.length) {
      notify.warn(`${withProducts.length === 1 ? "“" + sub(withProducts[0])?.name + "” still has" : withProducts.length + " of these still have"} products. Move them first.`);
      return false;
    }
    const one = ids.length === 1 ? sub(ids[0]) : null;
    if (!(await confirmBox({ title: one ? `Delete “${one.name}”?` : `Delete ${ids.length} sub categories?`, message: "This can’t be undone.", confirm: "Delete" }))) return false;
    db.subs = db.subs.filter((s) => !ids.includes(s.id));
    save();
    notify.error(one ? `“${one.name}” deleted` : `${ids.length} sub categories deleted`);
    return true;
  };

  const toggleSub = (id: string, on: boolean) => {
    const s = sub(id);
    if (!s) return;
    s.status = on ? "active" : "inactive";
    save();
    (on ? notify.success : notify.info)(`“${s.name}” ${on ? "activated" : "deactivated"}`);
    bump();
  };

  const bulk = async (act: string, value?: string) => {
    const ids = [...selection.ids] as string[];
    if (act === "delete") { if (await removeSubs(ids)) { selection.clear(); bump(); } return; }
    const target = value ? cat(value) : undefined;
    ids.forEach((id) => {
      const s = sub(id);
      if (!s) return;
      if (act === "on") s.status = "active";
      if (act === "off") s.status = "inactive";
      if (act === "move" && value && target) { s.catId = value; db.products.filter((p) => p.subId === id).forEach((p) => { p.catId = value; p.tone = target.tone; }); }
    });
    save();
    notify.success(act === "move" ? `${ids.length} sub categories moved to ${target?.name}` : `${ids.length} sub categories ${act === "on" ? "activated" : "deactivated"}`);
    selection.clear();
    bump();
  };

  const filtersActive = !!(q || parent || status !== "all");

  return (
    <>
      <ModuleHero
        group="catalog" groupTo="products" current="subCategories" icon="ti-category-2" title="Sub Categories"
        description="Break each category into focused shelves. Move sub categories between parents in bulk and the products inside follow automatically."
        actions={<>
          <Link to={all_routes.categories} className="btn-soft"><i className="ti ti-category" />Categories</Link>
          <button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={() => setEditing("")}><i className="ti ti-plus" />Add sub category</button>
        </>}
      />
      <KpiCards items={kpis(all)} />
      <section className="oc rise rise-1" aria-label="Sub category list">
        <div className="space-y-3 p-4 sm:p-5">
          <div>
            <p className="mb-1.5 text-[10.5px] font-bold uppercase tracking-widest text-muted">Parent category</p>
            <div className="pill-scroll" role="group" aria-label="Filter by parent category">
              <button type="button" className="vchip" aria-pressed={parent === ""} onClick={() => setParent("")}>All<b className="tabular-nums text-[11px]">{all.length}</b></button>
              {categories.map((c) => (
                <button key={c.id} type="button" className={`vchip tone-${c.tone}`} aria-pressed={parent === c.id} onClick={() => setParent(c.id)}>
                  <i className={`ti ${c.icon}`} style={{ color: "var(--tone)" }} />{c.name}<b className="tabular-nums text-[11px]">{all.filter((r) => r.s.catId === c.id).length}</b>
                </button>
              ))}
            </div>
          </div>
          <div className="tb">
            <div className="sfld"><i className="ti ti-search" /><input id="q" type="search" className="fld" placeholder="Search sub categories…" aria-label="Search sub categories" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as SubStatus)}><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="empty">Empty (no products)</option></FldSelect>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Sort sub categories" value={sort} onChange={(e) => setSort(e.target.value as SubSort)}><option value="name">Name A–Z</option><option value="parent">By parent</option><option value="products">Most products</option><option value="new">Newest first</option></FldSelect>
            <span className="ml-auto text-xs text-muted" aria-live="polite">{list.length} of {all.length} sub categories</span>
          </div>
        </div>
        <div>
          {!list.length ? (
            <Empty icon="ti-category-2" title="No sub categories found" text={filtersActive ? "Try a different parent, search or status." : "Add your first sub category."}
              action={<button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => setEditing("")}><i className="ti ti-plus" />Add sub category</button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl min-w-[46rem]">
                <thead>
                  <tr>
                    <th scope="col" className="w-10 !pr-0 pl-4">
                      <input type="checkbox" className="cb" aria-label="Select all on this page" checked={allOn} ref={(el) => { if (el) el.indeterminate = !allOn && someOn; }} onChange={(e) => selection.many(pageIds, e.target.checked)} />
                    </th>
                    <th scope="col">Sub category</th><th scope="col">Parent</th><th scope="col" className="num">Products</th><th scope="col">Active</th><th scope="col">Created</th><th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map((r) => {
                    const { s, parent: p } = r, sel = selection.has(s.id);
                    return (
                      <tr key={s.id} className={sel ? "is-selected" : ""}>
                        <td className="w-10 !pr-0 pl-4"><input type="checkbox" className="cb" checked={sel} onChange={(e) => selection.toggle(s.id, e.target.checked)} aria-label={`Select ${s.name}`} /></td>
                        <td>
                          <div className="flex items-center gap-3">
                            <span className={`oc-ico tone-${p ? p.tone : "gold"} !size-10 !text-base`}><i className={`ti ${s.icon || (p && p.icon) || "ti-category-2"}`} /></span>
                            <div className="min-w-0"><p className="truncate text-[13px] font-bold text-ink">{s.name}</p><p className="truncate text-[11px] text-muted">/{s.slug}{s.desc ? ` · ${s.desc}` : ""}</p></div>
                          </div>
                        </td>
                        <td>
                          {p ? (
                            <Link to={all_routes.categories} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold tone-${p.tone}`} style={{ color: "var(--tone)", background: "color-mix(in srgb,var(--tone) 12%,transparent)" }}><i className={`ti ${p.icon}`} />{p.name}</Link>
                          ) : <span className="text-xs text-muted">—</span>}
                        </td>
                        <td className="num"><Link to={`${all_routes.products}${p ? "?category=" + p.id : ""}`} className="font-bold hover:text-primary">{r.n}</Link></td>
                        <td><Switch checked={s.status === "active"} label={`${s.name} active`} onChange={(on) => toggleSub(s.id, on)} /></td>
                        <td className="whitespace-nowrap text-xs text-muted">{fmtDate(s.createdAt)}</td>
                        <td>
                          <div className="flex justify-end gap-0.5 pr-2">
                            <button type="button" className="ibtn" onClick={() => setEditing(s.id)} aria-label={`Edit ${s.name}`} title="Edit"><i className="ti ti-pencil" /></button>
                            <button type="button" className="ibtn is-danger" onClick={async () => { if (await removeSubs([s.id])) bump(); }} aria-label={`Delete ${s.name}`} title="Delete"><i className="ti ti-trash" /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {list.length > 0 && (
          <div className="border-t border-line p-4 sm:px-5">
            <Pager page={cur} per={per} total={list.length} onChange={(n) => { setPage(n.page); setPer(n.per); }} />
          </div>
        )}
      </section>
      <BulkBar
        count={selection.size}
        onClear={selection.clear}
        onAction={bulk}
        actions={[
          { id: "on", label: "Activate", icon: "ti-eye" },
          { id: "off", label: "Deactivate", icon: "ti-eye-off" },
          { id: "move", label: "Move to parent…", options: categories.map((c): [string, string] => [c.id, c.name]) },
          { id: "delete", label: "Delete", icon: "ti-trash", danger: true },
        ]}
      />
      {editing !== null && <SubDialog editing={editing} defaultParent={parent} onClose={() => setEditing(null)} onSaved={bump} />}
    </>
  );
}
