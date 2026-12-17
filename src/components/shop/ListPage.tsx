"use no memo";
/**
 * ListPage: generic, typed React port of the shop list-page engine (M_shop_engine.listPage).
 * One config object (the props) describes a whole page: hero, KPIs, status tabs with counts, search, select filters,
 * sort, table or card grid with selection + bulk bar, pager, row actions, quick-view drawer, add/edit form, delete,
 * CSV export. Tab / search / filters live in the URL (?q=&tab=&<filterId>=), so links like `${all_routes.orders}?tab=new` work.
 * The component subscribes to the shop store (useShop) and re-renders after every save()/commit(); it is marked
 * "use no memo" because it reads mutable in-place stores (React Compiler would cache stale rows).
 *
 * ## Usage
 *   <ListPage<Order>
 *     group="orders" current="orders" title="All Orders" icon="ti-shopping-cart" description="..."
 *     pageKey="orders" noun="order"
 *     rows={() => db.orders}
 *     kpis={(all) => [{ label: "Orders", icon: "ti-shopping-cart", value: all.length, tone: "gold" }]}
 *     tabs={[["new", "New", (o) => o.status === "new"], ["shipped", "Shipped", (o) => o.status === "shipped"]]}
 *     filters={[{ id: "pay", label: "Payment", all: "All payments", options: () => ["paid", "pending"], test: (o, v) => o.payment.status === v }]}
 *     sorts={{ new: ["Newest first", (a, b) => b.createdAt.localeCompare(a.createdAt)], total: ["Highest total", (a, b) => b.total - a.total] }}
 *     search={(o) => `${o.id} ${customer(o.customerId)?.name}`}
 *     columns={[{ h: "Order", render: (o) => <OrderLink id={o.id} /> }, { h: "Total", cls: "num", render: (o) => money(o.total) }]}
 *     actions={[{ id: "accept", icon: "ti-check", label: "Accept", primary: true, when: (o) => o.status === "new",
 *                 run: (o, api) => { setStatus(o, "processing", "Accepted"); api.done("Order accepted"); } }]}
 *     detail={(o, api) => ({ title: o.id, sub: "...", body: <Section title="Items">...</Section>, foot: <button onClick={() => api.run("accept", o)}>..</button> })}
 *     csv={{ file: "orders.csv", head: ["Order", "Total"], row: (o) => [o.id, o.total] }}
 *   />
 *
 * ## Props (the original cfg, with HTML-string callbacks turned into ReactNode callbacks)
 *  Hero:      group (moduleNav group), current (RouteKey), title (last word is gold), description, icon, heroActions (ReactNode before Export/Add).
 *  Identity:  pageKey (was cfg.key; view-choice storage key), noun / nouns ("order" / "orders"), id (id property, default "id").
 *  Data:      rows() -> records (called every render, return already-enriched rows; rows may be plain objects of any shape).
 *             kpis(all) -> Kpi[] (src/components/ui/KpiCards) from ALL rows.
 *             tabs: [key, label, predicate][]  ("All" added automatically; counts are live), tab: initial/default tab key.
 *             filters: [{ id, label, all, options: (string | [value,label])[] | () => same, test(row, value) }]  (URL param = id).
 *             sorts: { key: [label, compare(a,b)] }  first entry is the default.   search(row) -> text.   searchPlaceholder, per (page size, 10).
 *  Layout:    columns: [{ h, cls, render(row, api) -> ReactNode }] and/or card(row, actions, api) -> ReactNode (+ cardGrid classes).
 *             Both given = table/cards toggle (choice remembered). minWidth (table). empty: { icon, title, text }.
 *  Behaviour: actions: [{ id, icon, label, danger, primary, when(row), href(row) (router link), run(row, api) }]  extra row actions;
 *               "view" (eye), "edit" (pencil, when `form`) and "del" (trash, when `del`) are added automatically.
 *             detail(row, api) -> { thumb, title, sub, body, foot }  quick-view drawer; omit for a default one built from the columns; false = none.
 *             form: { title(row|null), sub, icon, tone, size, note, add, canEdit, fields: FormField[] | (row|null) => FormField[], defaults(), toValues(row),
 *                     validate(vals,row), save(vals,row|null,api) -> toast message | false }   (row is null when adding; see FormDialog for fields)
 *             del: { title(row), message(row), confirm, when(row), block(row) -> reason, run(row, api) -> message }
 *             bulk: [{ id, label, icon, danger, options (= dropdown), confirm(rows) -> { title, message, confirm }, run(rows, value, api) -> message }]
 *             csv: { file, head, row(r) }  (exports the filtered + sorted list).   addLabel (hero Add button text).
 *             top / above / below: ReactNode or (api) => ReactNode, rendered between hero and KPIs / between KPIs and the list / after the list.
 *  crumb / groupTo: passed to ModuleHero (last breadcrumb label, route of the module crumb link).   onInit(api), afterRender(api).
 *  api (passed to every callback): done(msg, tone) saves + toasts + refreshes; toast; refresh; state { q, tab, sort, f, page, per, view }; rows(); form(spec, initial)
 *             -> Promise<values|null>; confirm(opts) -> Promise<boolean>; openDrawer(id); closeDrawer(); edit(id?) (no id = add form); run(actionId, row);
 *             setTab(key); setFilter(id, value); setQuery(q); clearFilters().
 *  Handlers mutate the shop `db` in place and finish with api.done("message") (or return the message from form.save / del.run / bulk.run).
 *  `?new=1` in the URL opens the add form. Row ids are compared as strings.
 */
import { useEffect, useReducer, useRef, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import ModuleHero from "@/components/module/ModuleHero";
import KpiCards from "@/components/ui/KpiCards";
import BulkBar, { type BulkAction } from "@/components/ui/BulkBar";
import Pager from "@/components/ui/Pager";
import Empty from "@/components/ui/Empty";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { notify } from "@/core/ui/feedback";
import { commit } from "@/core/data/shop";
import { useShop } from "@/hooks/useShop";
import { useSelection } from "@/hooks/useSelection";
import { download, toCSV } from "@/utils/csv";
import { useFormDialog, type FormField, type FormPrompt, type FormValues } from "./FormDialog";
import RowActions from "./list/RowActions";
import Drawer from "./list/Drawer";
import type { DetailSpec, FilterSpec, ListApi, ListPageProps, ListState, Opts, Row, RowAction, TabSpec, ToastTone } from "./list/types";
import FldSelect from "@/components/prime/FldSelect";

const SIZES = [10, 20, 50];

const toast = (msg: string, tone: ToastTone = "success") => {
  if (tone === "danger") notify.error(msg);
  else if (tone === "warning") notify.warn(msg);
  else if (tone === "info") notify.info(msg);
  else notify.success(msg);
};
const optPairs = (o: Opts | (() => Opts) | undefined): [string, string][] => (typeof o === "function" ? o() : o || []).map((x) => (typeof x === "string" ? [x, x] : [x[0], x[1]]));
const human = (k: string) => k.replace(/([A-Z])/g, " $1").replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase());

function useStoredView(key: string, enabled: boolean, fallback: "table" | "cards"): ["table" | "cards", (v: "table" | "cards") => void] {
  const [view, setView] = useState<"table" | "cards">(() => {
    if (!enabled) return fallback;
    try { const v = localStorage.getItem(key); if (v === "cards" || v === "table") return v; } catch { /* storage unavailable */ }
    return fallback;
  });
  const set = (v: "table" | "cards") => {
    setView(v);
    try { localStorage.setItem(key, v); } catch { /* ignore */ }
  };
  return [view, set];
}

export default function ListPage<R extends Row>(cfg: ListPageProps<R>) {
  useShop(); // re-render after any save()/commit() on the shop store
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const [ask, formNode] = useFormDialog();
  const selection = useSelection();
  const [sp, setSp] = useSearchParams();

  const idk = cfg.id || "id";
  const noun = cfg.noun || "item";
  const nouns = cfg.nouns || noun + "s";
  const idOf = (r: R) => String((r as Record<string, unknown>)[idk]);
  const sortKeys = Object.keys(cfg.sorts || {});
  const filters: FilterSpec<R>[] = cfg.filters || [];
  const hasBoth = !!(cfg.card && cfg.columns);
  const defaultTab = cfg.tab || "all";
  const tabs: TabSpec<R>[] = (cfg.tabs || []).length ? (cfg.tabs![0][0] === "all" ? cfg.tabs! : [["all", "All", () => true], ...cfg.tabs!]) : [];

  /* ---- URL-backed state: ?q=&tab=&<filter>= ---- */
  const urlTab = sp.get("tab");
  const tab = tabs.some((t) => t[0] === urlTab) ? (urlTab as string) : defaultTab;
  const urlQ = sp.get("q") || "";
  const f: Record<string, string> = {};
  filters.forEach((x) => { const v = sp.get(x.id); if (v) f[x.id] = v; });
  const patch = (kv: Record<string, string>) => setSp((prev) => {
    const n = new URLSearchParams(prev);
    Object.entries(kv).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    return n;
  }, { replace: true });

  /* ---- local state ---- */
  const [sort, setSort] = useState(sortKeys[0]);
  const [per, setPer] = useState(cfg.per || 10);
  const [view, setView] = useStoredView(`shop:${cfg.pageKey}:view`, hasBoth, cfg.card && !cfg.columns ? "cards" : "table");
  const [qInput, setQInput] = useState(urlQ);
  const sig = `${urlQ}|${tab}|${JSON.stringify(f)}|${sort}`;
  const [pg, setPg] = useState({ page: 1, sig });
  const [drawerId, setDrawerId] = useState<string | null>(null);

  /* search box: typing is debounced into the URL; an external URL change refills the box */
  const sentQ = useRef(urlQ);
  useEffect(() => { if (urlQ !== sentQ.current) { sentQ.current = urlQ; setQInput(urlQ); } }, [urlQ]);
  useEffect(() => {
    if (qInput === sentQ.current) return;
    const t = setTimeout(() => { sentQ.current = qInput; patch({ q: qInput }); }, 160);
    return () => clearTimeout(t);
  });

  /* ---- data ---- */
  const all = cfg.rows();
  const get = (id: string | number) => all.find((r) => idOf(r) === String(id));
  const q = urlQ.trim().toLowerCase();
  const activeTab = tabs.find((t) => t[0] === tab);
  const matches = (r: R) => {
    if (activeTab && !activeTab[2](r)) return false;
    for (const x of filters) { const v = f[x.id]; if (v && !x.test(r, v)) return false; }
    return !q || String(cfg.search(r)).toLowerCase().includes(q);
  };
  const cmp = (cfg.sorts[sort] || cfg.sorts[sortKeys[0]])?.[1];
  const list = all.filter(matches);
  if (cmp) list.sort(cmp);
  const filtersOn = !!(urlQ || Object.values(f).some(Boolean) || (tabs.length && tab !== "all" && tab !== defaultTab));
  const pages = Math.max(1, Math.ceil(list.length / per));
  const page = Math.min(pg.sig === sig ? pg.page : 1, pages);
  const slice = list.slice((page - 1) * per, page * per);

  useEffect(() => { selection.prune(all.map(idOf)); });

  /* ---- actions ---- */
  const done = (msg?: string, tone: ToastTone = "success") => {
    commit();
    if (msg) toast(msg, tone);
    bump();
  };
  const actionsOf = (r: R): RowAction<R>[] => {
    const a: RowAction<R>[] = [];
    if (cfg.detail !== false) a.push({ id: "view", icon: "ti-eye", label: "View details" });
    (cfg.actions || []).forEach((x) => { if (!x.when || x.when(r)) a.push(x); });
    if (cfg.form && (!cfg.form.canEdit || cfg.form.canEdit(r))) a.push({ id: "edit", icon: "ti-pencil", label: "Edit" });
    if (cfg.del && (!cfg.del.when || cfg.del.when(r))) a.push({ id: "del", icon: "ti-trash", label: "Delete", danger: true });
    return a;
  };
  async function removeRow(r: R) {
    const d = cfg.del!;
    const why = d.block && d.block(r);
    if (why) { toast(why, "warning"); return; }
    if (!(await confirmBox({ title: d.title(r), message: d.message ? d.message(r) : "This can’t be undone.", confirm: d.confirm || "Delete" }))) return;
    const msg = d.run(r, api);
    if (drawerId === idOf(r)) setDrawerId(null);
    done(msg || "Deleted", "danger");
  }
  async function openForm(r: R | null) {
    const fm = cfg.form!;
    const prompt: FormPrompt = {
      title: fm.title(r), sub: fm.sub ? fm.sub(r) : "", icon: fm.icon || (r ? "ti-pencil" : "ti-plus"), size: fm.size, tone: fm.tone,
      fields: typeof fm.fields === "function" ? () => (fm.fields as (x: R | null) => FormField[])(r) : fm.fields,
      validate: fm.validate ? (v) => fm.validate!(v, r) : undefined,
      submit: r ? "Save changes" : fm.add || "Add " + noun, note: fm.note,
    };
    const vals = await ask(prompt, r ? fm.toValues(r) : fm.defaults ? fm.defaults() : {});
    if (!vals) return;
    const msg = fm.save(vals, r, api);
    if (msg !== false) done(msg || "Saved");
  }
  async function runAction(id: string, r: R) {
    if (id === "view") { setDrawerId(idOf(r)); return; }
    if (id === "edit") return openForm(r);
    if (id === "del") return removeRow(r);
    const a = (cfg.actions || []).find((x) => x.id === id);
    if (a?.run) await a.run(r, api);
  }
  async function bulkAction(id: string, value?: string) {
    const b = cfg.bulk?.find((x) => x.id === id);
    const rows = cfg.rows().filter((r) => selection.has(idOf(r)));
    if (!b || !rows.length) return;
    if (b.confirm) {
      const c = b.confirm(rows);
      if (!(await confirmBox({ title: c.title, message: c.message, confirm: c.confirm || "Confirm", tone: b.danger ? "danger" : "warning", icon: b.icon || "ti-check" }))) return;
    }
    const msg = b.run(rows, value, api);
    selection.clear();
    done(msg || "Done", b.danger ? "danger" : "success");
  }
  const resetFilters = () => {
    setQInput("");
    sentQ.current = "";
    const kv: Record<string, string> = { q: "", tab: "" };
    filters.forEach((x) => { kv[x.id] = ""; });
    patch(kv);
  };

  const api: ListApi<R> = {
    done, toast, refresh: bump,
    state: { q: urlQ, tab, sort, f, page, per, view } as ListState,
    rows: () => cfg.rows(),
    form: ask as (spec: FormPrompt, initial?: FormValues) => Promise<FormValues | null>,
    confirm: confirmBox,
    openDrawer: (id) => setDrawerId(String(id)),
    closeDrawer: () => setDrawerId(null),
    edit: (id) => { const r = id == null ? null : get(id); if (cfg.form && (id == null || r)) void openForm(r ?? null); },
    run: (id, r) => runAction(id, r),
    setTab: (k) => patch({ tab: k === defaultTab ? "" : k }),
    setFilter: (id, v) => patch({ [id]: v }),
    setQuery: (v) => { setQInput(v); sentQ.current = v; patch({ q: v }); },
    clearFilters: resetFilters,
  };

  /* ?new=1 opens the add form once; onInit runs once after mount */
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    cfg.onInit?.(api);
    if (sp.get("new") && cfg.form) { patch({ new: "" }); void openForm(null); }
  });
  useEffect(() => { cfg.afterRender?.(api); });

  /* ---- drawer ---- */
  const defaultDetail = (r: R): DetailSpec => {
    const rec = r as Record<string, unknown>;
    const rows: (readonly [string, ReactNode])[] = cfg.columns
      ? cfg.columns.filter((c) => typeof c.h === "string" && c.h.trim()).map((c) => [c.h as string, c.render(r, api)] as const)
      : Object.entries(rec).filter(([, v]) => v !== "" && v != null && typeof v !== "object").map(([k, v]) => [human(k), String(v)] as const);
    const title = (rec.name || rec.title || rec.code || rec.label || idOf(r)) as string;
    const acts = actionsOf(r).filter((a) => a.id !== "view" && !a.href && (a.primary || a.id === "edit" || a.id === "del"));
    return {
      thumb: <span className="oc-ico tone-gold"><i className="ti ti-eye" /></span>, title: String(title), sub: idOf(r),
      body: (
        <dl className="divide-y divide-line rounded-2xl border border-line text-xs">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-start justify-between gap-4 px-3.5 py-2.5"><dt className="shrink-0 text-muted">{k}</dt><dd className="min-w-0 text-right font-semibold text-ink">{v}</dd></div>
          ))}
        </dl>
      ),
      foot: acts.length ? (
        <>
          <span />
          <div className="flex flex-wrap items-center gap-2">
            {acts.map((a) => <button key={a.id} type="button" className={a.danger ? "btn-soft !text-danger" : "btn-soft"} onClick={() => void runAction(a.id, r)}><i className={`ti ${a.icon}`} />{a.label}</button>)}
          </div>
        </>
      ) : undefined,
    };
  };
  const drawerRow = drawerId != null ? get(drawerId) : undefined;
  const drawerSpec = drawerRow ? (typeof cfg.detail === "function" ? cfg.detail(drawerRow, api) : defaultDetail(drawerRow)) : null;

  /* ---- csv ---- */
  const exportCsv = () => {
    if (!cfg.csv) return;
    download(cfg.csv.file, toCSV([cfg.csv.head, ...list.map(cfg.csv.row)]));
    toast(`Exported ${list.length} ${list.length === 1 ? noun : nouns}`, "info");
  };

  /* ---- render pieces ---- */
  const bulkActions: BulkAction[] = (cfg.bulk || []).map((b) => ({ id: b.id, label: b.label, icon: b.icon, danger: b.danger, options: b.options }));
  const pageIds = slice.map(idOf);
  const nSel = pageIds.filter((id) => selection.has(id)).length;
  const emptyCfg = cfg.empty || {};
  const note = list.length === all.length ? `${all.length} ${all.length === 1 ? noun : nouns}` : `${list.length} of ${all.length} ${nouns} match`;
  const slot = (s: ReactNode | ((a: ListApi<R>) => ReactNode) | undefined) => (typeof s === "function" ? s(api) : s);

  const rowActions = (r: R) => <RowActions actions={actionsOf(r)} row={r} id={idOf(r)} onRun={(a) => void runAction(a.id, r)} />;

  return (
    <>
      <ModuleHero
        group={cfg.group} current={cfg.current} title={cfg.title} description={cfg.description} icon={cfg.icon} crumb={cfg.crumb} groupTo={cfg.groupTo}
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            {cfg.heroActions}
            {cfg.csv && <button type="button" className="btn-soft" id="export-btn" onClick={exportCsv}><i className="ti ti-file-export" />Export</button>}
            {cfg.form && <button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" id="add-btn" onClick={() => void openForm(null)}><i className="ti ti-plus" />{cfg.addLabel || "Add " + noun}</button>}
          </div>
        }
      />
      {slot(cfg.top)}
      {cfg.kpis && <KpiCards items={cfg.kpis(all)} />}
      {slot(cfg.above)}
      <section className="oc rise rise-1" aria-label={`${cfg.title} list`}>
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {tabs.length > 0 && (
              <div id="tabs" className="tabs -ml-1" role="tablist" aria-label="Filter by status">
                {tabs.map(([key, label, pred]) => (
                  <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? "is-active" : ""} onClick={() => api.setTab(key)}>
                    {label}<b>{all.filter(pred).length}</b>
                  </button>
                ))}
              </div>
            )}
            <p id="result-note" className="text-xs text-muted" aria-live="polite">{note}</p>
          </div>
          <div className="tb">
            <div className="sfld"><i className="ti ti-search" /><input id="q" type="search" className="fld" placeholder={cfg.searchPlaceholder || `Search ${nouns}…`} aria-label="Search" autoComplete="off" value={qInput} onChange={(e) => setQInput(e.target.value)} /></div>
            {filters.map((x) => (
              <FldSelect key={x.id} className="fld fld-sm !w-auto max-w-[12rem]" aria-label={x.label} value={f[x.id] || ""} onChange={(e) => api.setFilter(x.id, e.target.value)}>
                <option value="">{x.all || "All"}</option>
                {optPairs(x.options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </FldSelect>
            ))}
            {sortKeys.length > 1 && (
              <FldSelect id="f-sort" className="fld fld-sm !w-auto" aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                {sortKeys.map((k) => <option key={k} value={k}>{cfg.sorts[k][0]}</option>)}
              </FldSelect>
            )}
            <div className="ml-auto flex items-center gap-2">
              {filtersOn && <button type="button" id="reset-filters" className="btn-soft" onClick={resetFilters}><i className="ti ti-filter-off" />Clear</button>}
              {hasBoth && (
                <div id="view-toggle" className="view-toggle" role="group" aria-label="Layout">
                  <button type="button" className={view === "table" ? "is-active" : ""} aria-pressed={view === "table"} aria-label="Table view" title="Table view" onClick={() => setView("table")}><i className="ti ti-list" /></button>
                  <button type="button" className={view === "cards" ? "is-active" : ""} aria-pressed={view === "cards"} aria-label="Card view" title="Card view" onClick={() => setView("cards")}><i className="ti ti-layout-grid" /></button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div id="list">
          {!list.length ? (
            <Empty
              icon={emptyCfg.icon || "ti-search"} title={emptyCfg.title || `No ${nouns} found`}
              text={filtersOn ? "Nothing matches the current filters. Try a different search or clear the filters." : emptyCfg.text || `There are no ${nouns} yet.`}
              action={filtersOn ? <button type="button" className="btn-soft" onClick={resetFilters}><i className="ti ti-filter-off" />Clear filters</button> : undefined}
            />
          ) : view === "cards" && cfg.card ? (
            <div className={`${cfg.cardGrid || "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"} px-4 pb-5 sm:px-5`}>
              {slice.map((r) => <div key={idOf(r)} className="contents" data-id={idOf(r)}>{cfg.card!(r, rowActions(r), api)}</div>)}
            </div>
          ) : cfg.columns ? (
            <div className="overflow-x-auto">
              <table className="tbl" style={{ minWidth: cfg.minWidth || "52rem" }}>
                <thead>
                  <tr>
                    {cfg.bulk && (
                      <th scope="col" className="w-10 !pr-0 pl-4">
                        <input
                          type="checkbox" className="cb" aria-label="Select all on this page" checked={nSel > 0 && nSel === pageIds.length}
                          ref={(el) => { if (el) el.indeterminate = nSel > 0 && nSel < pageIds.length; }}
                          onChange={(e) => selection.many(pageIds, e.target.checked)}
                        />
                      </th>
                    )}
                    {cfg.columns.map((c, i) => <th key={i} scope="col" className={c.cls || ""}>{c.h}</th>)}
                    <th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map((r) => {
                    const id = idOf(r);
                    const on = selection.has(id);
                    return (
                      <tr key={id} data-id={id} className={on ? "is-selected" : ""}>
                        {cfg.bulk && <td className="w-10 !pr-0 pl-4"><input type="checkbox" className="cb" aria-label={`Select ${id}`} checked={on} onChange={(e) => selection.toggle(id, e.target.checked)} /></td>}
                        {cfg.columns!.map((c, i) => <td key={i} className={c.cls || ""}>{c.render(r, api)}</td>)}
                        <td className="pr-3">{rowActions(r)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : null}
        </div>
        {list.length > 0 && (
          <div id="pager" className="border-t border-line p-4 sm:px-5">
            <Pager
              page={page} per={per} total={list.length} sizes={SIZES}
              onChange={(s) => { setPg({ page: s.page, sig }); setPer(s.per); document.getElementById("list")?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }}
            />
          </div>
        )}
      </section>
      {slot(cfg.below)}
      {cfg.bulk && <BulkBar count={selection.size} actions={bulkActions} onAction={(id, v) => void bulkAction(id, v)} onClear={selection.clear} />}
      <Drawer visible={!!drawerSpec} onHide={() => setDrawerId(null)} label={`${noun} details`} spec={drawerSpec} />
      {formNode}
    </>
  );
}
