"use no memo";
/**
 * EngineListPage: React port of the module engine's listPage(cfg) (`M_modules_engine` in the template's script.js).
 * One typed config describes the whole page: hero (+ Export / Add buttons), KPI row, tabs with live counts, select
 * filters, sort, debounced search, table with selection, row actions (custom + Edit + Delete), bulk bar (custom sets +
 * Delete), pager, detail drawer, add/edit dialog with validation, CSV export, optional drag-and-drop reordering.
 * Data is an mstore collection: `coll(cfg.key, cfg.seed)` (live array, mutated in place) and `persist(cfg.key)`.
 * The file is "use no memo" and bumps a revision after every change, because the collection is mutated in place.
 *
 *   const cfg: ListConfig<Banner> = {
 *     group: "store", current: "websiteBanners", key: "banners", seed: bannerSeed, idPrefix: "BN-", idStart: 1001,
 *     title: "Website Banners", icon: "ti-photo", singular: "banner", desc: "…",
 *     defaults: { status: "active" },
 *     kpis: (rows) => [{ label: "Total banners", value: rows.length, icon: "ti-photo", tone: "gold" }],
 *     tabs: [["all", "All", () => true], ["active", "Active", (r) => r.status === "active"]],
 *     filters: [{ key: "placement", label: "All placements", options: PLACEMENTS }],
 *     search: ["title", "placement"],                       // or (r) => text
 *     sorts: [["order", "Sort order", (a, b) => a.order - b.order]],   // first is the default
 *     columns: [{ label: "Banner", cell: (r, c) => c.link(r, <b>{r.title}</b>) }, { label: "Order", num: true, key: "order" }],
 *     detail: (r) => <dl>…</dl>, detailTitle: (r) => r.title,          // drawer; or detailHref: (r) => path
 *     form: { title: "Add banner", sub: "…", wide: true, fields: [{ name: "title", label: "Title", required: true }] },
 *     onSave: (row, isNew, api) => {…},                    // before persisting
 *     actions: [{ id: "pause", icon: "ti-player-pause", label: "Pause", show: (r) => …, run: (r, api) => { r.status = "paused"; api.toast("Banner paused", "info"); } }],
 *     bulk: [{ id: "on", label: "Activate", icon: "ti-player-play", set: { status: "active" } }],   // Delete is added automatically
 *     export: [["ID", (r) => r.id], …],                    // false = no Export button
 *     reorder: { field: "position", sort: "pos", label: (r) => r.name, scope?: (r) => r.location },
 *   };
 *   export default function WebsiteBanners() { return <EngineListPage cfg={cfg} />; }
 *
 * Optional `after` prop: extra page sections rendered in #body after the list card (e.g. a settings card).
 * Other options: base (permanent filter), canCreate / canDelete / select (false to turn off), per (page size, 10),
 * minWidth (rem, 52), addLabel, tone (form icon tile), heroActions [{ id, label, icon, primary, href, run(api) }].
 * api (to actions, onSave, detail, cell ctx): refresh, save, rows, toast(msg, tone), confirmBox, openForm(row?), openDetail, closeDetail, state.
 * Toasts and copy match the original: "<singular> added|updated|deleted", "Delete this <singular>?", "Exported N <singular>s".
 */
import { useEffect, useReducer, useState, type CSSProperties, type DragEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import KpiCards from "@/components/ui/KpiCards";
import BulkBar, { type BulkAction } from "@/components/ui/BulkBar";
import Pager from "@/components/ui/Pager";
import Empty from "@/components/ui/Empty";
import FldSelect from "@/components/prime/FldSelect";
import { Dialog } from "@/components/prime/Dialog";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { coll, nextId, persist } from "@/core/data/mstore";
import { useSelection } from "@/hooks/useSelection";
import { download, toCSV } from "@/utils/csv";
import { plural } from "@/utils/format";
import EngineShell from "./EngineShell";
import EngineForm from "./EngineForm";
import { optPairs, toRaw } from "./formLogic";
import { toast } from "./util";
import type { CellCtx, EngineRow, HeroAction, ListApi, ListConfig, ListState, SortDef, Values } from "./types";

const SIZES = [10, 20, 50];

interface FormState<R> { row: R | null; open: boolean; n: number }

export default function EngineListPage<R extends EngineRow>({ cfg, after }: { cfg: ListConfig<R>; after?: ReactNode }) {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const rows = coll<R>(cfg.key, cfg.seed);
  const singular = cfg.singular || "item";
  const Singular = cfg.singular || "Item";
  const canCreate = !!cfg.form && cfg.canCreate !== false;
  const canDelete = cfg.canDelete !== false && !!cfg.form;
  const tabs = cfg.tabs || null;
  const sorts: SortDef<R>[] = cfg.sorts || [["default", "Default", () => 0]];
  const filterDefs = cfg.filters || [];

  /* ---- state (local, like the original) ---- */
  const [qInput, setQInput] = useState("");
  const [state, setState] = useState<ListState>(() => ({ q: "", tab: tabs ? tabs[0][0] : "all", filters: {}, sort: sorts[0][0], page: 1, per: cfg.per || 10 }));
  const patch = (p: Partial<ListState>) => setState((s) => ({ ...s, ...p }));
  useEffect(() => {
    if (qInput === state.q) return;
    const t = setTimeout(() => patch({ q: qInput, page: 1 }), 160);
    return () => clearTimeout(t);
  });
  const sel = useSelection();
  const [form, setForm] = useState<FormState<R> | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ from: string; over: string | null } | null>(null);

  /* ---- data ---- */
  const base = rows.filter((r) => !cfg.base || cfg.base(r));
  const matches = (r: R) => {
    if (tabs) { const t = tabs.find((x) => x[0] === state.tab); if (t && !t[2](r)) return false; }
    for (const [i, v] of Object.entries(state.filters)) {
      const fd = filterDefs[Number(i)];
      if (v && fd && String(fd.get ? fd.get(r) : (r as Record<string, unknown>)[fd.key as string]) !== v) return false;
    }
    const q = state.q.trim().toLowerCase();
    if (q) {
      const rec = r as Record<string, unknown>;
      const hay = typeof cfg.search === "function" ? cfg.search(r) : (cfg.search || ["id"]).map((k) => rec[k]).join(" ");
      if (!String(hay).toLowerCase().includes(q)) return false;
    }
    return true;
  };
  const list = base.filter(matches).sort((sorts.find((s) => s[0] === state.sort) || sorts[0])[2]);
  const filtersOn = !!(state.q || Object.values(state.filters).some(Boolean) || (tabs && state.tab !== tabs[0][0]));
  const pages = Math.max(1, Math.ceil(list.length / state.per));
  const page = Math.min(state.page, pages);
  const slice = list.slice((page - 1) * state.per, page * state.per);
  const pageIds = slice.map((r) => r.id);
  const hasSel = cfg.select !== false && (canDelete || (cfg.bulk || []).length > 0);
  const hasActions = (cfg.actions || []).length > 0 || !!cfg.form;
  const rowById = (id: string | null) => (id == null ? undefined : rows.find((r) => String(r.id) === id));

  useEffect(() => { sel.prune(rows.map((r) => r.id)); });

  /* ---- api ---- */
  const save = () => { if (!persist(cfg.key)) toast("Browser storage is full, so this change will be lost on reload.", "danger"); };
  const api: ListApi<R> = {
    refresh: bump, save, rows, toast, confirmBox, state: { ...state, page },
    openForm: (row) => openForm(row), openDetail: (row) => setDetailId(String(row.id)), closeDetail: () => setDetailId(null),
  };
  const ctx: CellCtx<R> = {
    api,
    link: (row, inner) => cfg.detailHref
      ? <Link to={cfg.detailHref(row)} className="text-left hover:text-primary">{inner}</Link>
      : cfg.detail
        ? <button type="button" className="text-left hover:text-primary" data-open={row.id} onClick={() => setDetailId(String(row.id))}>{inner}</button>
        : inner,
  };

  function openForm(row?: R) { setForm((f) => ({ row: row || null, open: true, n: (f?.n || 0) + 1 })); }
  function submitForm(vals: Values) {
    const editing = form?.row || null;
    if (editing) {
      Object.assign(editing, vals);
      cfg.onSave?.(editing, false, api);
    } else {
      const r = { id: nextId(cfg.idPrefix || "ID-", rows, cfg.idStart || 1001), createdAt: new Date().toISOString(), ...(cfg.defaults || {}), ...vals } as unknown as R;
      cfg.onSave?.(r, true, api);
      rows.unshift(r);
    }
    save();
    setForm((f) => (f ? { ...f, open: false } : f));
    toast(editing ? `${Singular} updated` : `${Singular} added`);
    bump();
  }
  async function del(r: R) {
    if (!(await confirmBox({ title: `Delete this ${singular}?`, message: "This can’t be undone.", confirm: "Delete" }))) return;
    const i = rows.indexOf(r);
    if (i >= 0) rows.splice(i, 1);
    save();
    if (detailId === String(r.id)) setDetailId(null);
    toast(`${Singular} deleted`, "danger");
    bump();
  }
  async function act(id: string, r: R) {
    const a = (cfg.actions || []).find((x) => x.id === id);
    if (!a) return;
    if ((await a.run(r, api)) !== false) { save(); bump(); }
  }

  /* ---- bulk ---- */
  const bulkDefs: BulkAction[] = [
    ...(cfg.bulk || []).map((b) => ({ id: "b-" + b.id, label: b.label, icon: b.icon })),
    ...(canDelete ? [{ id: "delete", label: "Delete", icon: "ti-trash", danger: true }] : []),
  ];
  async function onBulk(id: string) {
    const ids = [...sel.ids].map(String);
    const n = plural(ids.length, singular);
    if (id === "delete") {
      if (!(await confirmBox({ title: `Delete ${n}?`, message: "This can’t be undone.", confirm: "Delete" }))) return;
      rows.splice(0, rows.length, ...rows.filter((r) => !ids.includes(String(r.id))));
      save(); toast(`${n} deleted`, "danger"); sel.clear(); bump();
      return;
    }
    const def = (cfg.bulk || []).find((b) => "b-" + b.id === id);
    if (!def) return;
    rows.filter((r) => ids.includes(String(r.id))).forEach((r) => { Object.assign(r, def.set || {}); def.run?.(r, api); });
    save(); toast(`${def.label}: ${n}`); sel.clear(); bump();
  }

  /* ---- export ---- */
  function exportCsv() {
    const cols = Array.isArray(cfg.export)
      ? cfg.export
      : [["ID", (r: R) => r.id] as const, ...(cfg.form ? cfg.form.fields.map((f) => [f.label, (r: R) => (r as Record<string, unknown>)[f.name] as string] as const) : [])];
    download(`${cfg.key}.csv`, toCSV([cols.map((c) => c[0]), ...list.map((r) => cols.map((c) => c[1](r)))]));
    toast(`Exported ${plural(list.length, cfg.singular || "row")}`, "info");
  }

  /* ---- drag reorder ---- */
  const ro = cfg.reorder;
  const dragOn = !!ro && state.sort === ro.sort && !state.q && !Object.values(state.filters).some(Boolean);
  const scopeOf = (r: R) => (ro?.scope ? ro.scope(r) : "");
  const posOf = (r: R) => Number((r as Record<string, unknown>)[ro!.field]) || 0;
  function moveRow(fromId: string, toId: string) {
    const from = rowById(fromId), to = rowById(toId);
    if (!ro || !from || !to || from === to || scopeOf(from) !== scopeOf(to)) return;
    const group = rows.filter((r) => scopeOf(r) === scopeOf(from)).sort((a, b) => posOf(a) - posOf(b));
    const target = group.indexOf(to);
    group.splice(group.indexOf(from), 1);
    group.splice(target, 0, from);
    group.forEach((r, k) => { (r as Record<string, unknown>)[ro.field] = k + 1; });
    save();
    toast(`Moved "${ro.label(from)}" to position ${target + 1}`, "info");
    bump();
  }
  const dragProps = (r: R) => {
    if (!dragOn) return {};
    const id = String(r.id);
    const style: CSSProperties | undefined = drag?.over === id && drag.from !== id ? { boxShadow: "inset 0 2px 0 var(--color-primary)" } : drag?.from === id ? { opacity: 0.45 } : undefined;
    return {
      draggable: true, style, title: "Drag to reorder",
      onDragStart: (e: DragEvent) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", id); setDrag({ from: id, over: null }); },
      onDragOver: (e: DragEvent) => {
        const from = rowById(drag?.from ?? null);
        if (!from || scopeOf(from) !== scopeOf(r)) return;
        e.preventDefault();
        if (drag?.over !== id) setDrag((d) => (d ? { ...d, over: id } : d));
      },
      onDrop: (e: DragEvent) => { e.preventDefault(); if (drag) moveRow(drag.from, id); setDrag(null); },
      onDragEnd: () => setDrag(null),
    };
  };

  /* ---- hero ---- */
  const heroActions: HeroAction[] = [
    ...(cfg.heroActions || []).map((a) => ({ ...a, run: a.run ? () => { if (a.run!(api) !== false) bump(); } : undefined })),
    ...(cfg.export !== false ? [{ id: "export", label: "Export", icon: "ti-file-export", run: exportCsv }] : []),
    ...(canCreate ? [{ id: "add", label: cfg.addLabel || `Add ${singular}`, icon: "ti-plus", primary: true, run: () => openForm() }] : []),
  ];

  const clear = () => { setQInput(""); setState((s) => ({ ...s, q: "", filters: {}, tab: tabs ? tabs[0][0] : s.tab, page: 1 })); };
  const nSel = pageIds.filter((id) => sel.has(id)).length;
  const detailRow = rowById(detailId);
  const f = cfg.form;

  let listBody: ReactNode;
  if (!list.length) {
    listBody = (
      <Empty
        icon={cfg.icon || "ti-search"} title={`No ${singular}s found`}
        text={filtersOn ? "Nothing matches the current filters." : "There is nothing here yet."}
        action={filtersOn
          ? <button type="button" className="btn-soft" data-clear onClick={clear}><i className="ti ti-filter-off" />Clear filters</button>
          : canCreate ? <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" data-add onClick={() => openForm()}><i className="ti ti-plus" />{cfg.addLabel || "Add " + singular}</button> : undefined}
      />
    );
  } else {
    listBody = (
      <div className="overflow-x-auto">
        <table className="tbl" style={{ minWidth: `${cfg.minWidth || 52}rem` }}>
          <thead>
            <tr>
              {hasSel && (
                <th scope="col" className="w-10 !pr-0 pl-4">
                  <input
                    type="checkbox" className="cb" data-master aria-label="Select all"
                    checked={pageIds.length > 0 && nSel === pageIds.length}
                    ref={(el) => { if (el) el.indeterminate = nSel > 0 && nSel < pageIds.length; }}
                    onChange={(e) => sel.many(pageIds, e.target.checked)}
                  />
                </th>
              )}
              {cfg.columns.map((c) => <th key={c.label} scope="col" className={c.num ? "num" : ""}>{c.label}</th>)}
              {(hasActions || canDelete) && <th scope="col"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {slice.map((r) => {
              const on = sel.has(r.id);
              const rec = r as Record<string, unknown>;
              return (
                <tr key={r.id} data-id={r.id} className={`${on ? "is-selected" : ""} ${dragOn ? "cursor-grab" : ""}`.trim() || undefined} {...dragProps(r)}>
                  {hasSel && <td className="w-10 !pr-0 pl-4"><input type="checkbox" className="cb" data-sel={r.id} checked={on} aria-label="Select" onChange={(e) => sel.toggle(r.id, e.target.checked)} /></td>}
                  {cfg.columns.map((c) => <td key={c.label} className={c.num ? "num" : ""}>{c.cell ? c.cell(r, ctx) : String(rec[c.key as string] ?? "")}</td>)}
                  {(hasActions || canDelete) && (
                    <td>
                      <div className="flex justify-end gap-0.5 pr-2">
                        {(cfg.actions || []).filter((a) => !a.show || a.show(r)).map((a) => (
                          <button key={a.id} type="button" className="ibtn" data-act={a.id} aria-label={a.label} title={a.label} onClick={() => void act(a.id, r)}><i className={`ti ${a.icon}`} /></button>
                        ))}
                        {f && <button type="button" className="ibtn" data-edit aria-label="Edit" title="Edit" onClick={() => openForm(r)}><i className="ti ti-pencil" /></button>}
                        {canDelete && <button type="button" className="ibtn is-danger" data-del aria-label="Delete" title="Delete" onClick={() => void del(r)}><i className="ti ti-trash" /></button>}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <EngineShell group={cfg.group} current={cfg.current} title={cfg.title} desc={cfg.desc} icon={cfg.icon} actions={heroActions}>
      {cfg.kpis && <KpiCards items={cfg.kpis(base)} />}
      <section className="oc rise rise-1">
        <div className="space-y-3 p-4 sm:p-5">
          {tabs && (
            <div id="tabs" className="tabs -ml-1" role="tablist">
              {tabs.map(([k, l, fn]) => (
                <button key={k} type="button" role="tab" aria-selected={state.tab === k} data-tab={k} className={state.tab === k ? "is-active" : ""} onClick={() => patch({ tab: k, page: 1 })}>
                  {l}<b>{base.filter(fn).length}</b>
                </button>
              ))}
            </div>
          )}
          <div className="tb">
            <div className="sfld"><i className="ti ti-search" /><input id="q" type="search" className="fld" placeholder={`Search ${singular}s…`} aria-label="Search" autoComplete="off" value={qInput} onChange={(e) => setQInput(e.target.value)} /></div>
            {filterDefs.map((fd, i) => (
              <FldSelect key={i} className="fld fld-sm !w-auto max-w-[11rem]" aria-label={fd.label} value={state.filters[i] || ""} onChange={(e) => setState((s) => ({ ...s, filters: { ...s.filters, [i]: e.target.value }, page: 1 }))}>
                <option value="">{fd.label}</option>
                {optPairs(fd.options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </FldSelect>
            ))}
            {sorts.length > 1 && (
              <FldSelect id="sort" className="fld fld-sm !w-auto" aria-label="Sort" value={state.sort} onChange={(e) => patch({ sort: e.target.value, page: 1 })}>
                {sorts.map((s) => <option key={s[0]} value={s[0]}>{s[1]}</option>)}
              </FldSelect>
            )}
            <button type="button" id="clear" className="btn-soft ml-auto" hidden={!filtersOn} onClick={clear}><i className="ti ti-filter-off" />Clear</button>
            <span id="note" className="ml-auto text-xs text-muted" aria-live="polite">{`${list.length} of ${base.length}`}</span>
          </div>
        </div>
        <div id="list">{listBody}</div>
        <div id="pager" className="border-t border-line p-4 sm:px-5" hidden={!list.length}>
          <Pager page={page} per={state.per} total={list.length} sizes={SIZES} onChange={(s) => patch({ page: s.page, per: s.per })} />
        </div>
      </section>
      {after}

      {hasSel && bulkDefs.length > 0 && <BulkBar count={sel.size} actions={bulkDefs} onAction={(id) => void onBulk(id)} onClear={sel.clear} />}

      {cfg.detail && (
        <Dialog visible={!!detailRow} onHide={() => setDetailId(null)} variant="drawer" title={detailRow ? (cfg.detailTitle ? cfg.detailTitle(detailRow) : detailRow.id) : ""}>
          {detailRow && cfg.detail(detailRow, api)}
        </Dialog>
      )}

      {f && form && (
        <EngineForm
          key={form.n} visible={form.open}
          title={form.row ? f.editTitle || `Edit ${singular}` : f.title || `Add ${singular}`} sub={f.sub}
          icon={cfg.icon || "ti-plus"} tone={cfg.tone || "gold"} wide={f.wide} fields={f.fields}
          initial={toRaw(f.fields, form.row, form.row ? undefined : cfg.defaults)}
          submit={form.row ? "Save changes" : f.submit || "Create"}
          onSubmit={submitForm} onCancel={() => setForm((x) => (x ? { ...x, open: false } : x))}
        />
      )}
    </EngineShell>
  );
}
