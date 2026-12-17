import { useEffect, useReducer, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import {
  allProducts, brand, cat, db, deleteProduct, img as imgOf, nextId, product as getProduct, save, slug, sub, subsOf, touch, variantsOf,
  type EnrichedProduct,
} from "@/core/data/catalog";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { download, toCSV } from "@/utils/csv";
import { moneyShort, money, num, pct } from "@/utils/format";
import BulkBar from "@/components/ui/BulkBar";
import Chip from "@/components/ui/Chip";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import Pager from "@/components/ui/Pager";
import Stars from "@/components/ui/Stars";
import StockBar from "@/components/ui/StockBar";
import Thumb from "@/components/ui/Thumb";
import { useSelection } from "@/hooks/useSelection";
import ModuleHero from "@/components/module/ModuleHero";
import ImportDialog from "./products/ImportDialog";
import QuickView from "./products/QuickView";
import { SORTS, STATE_COLOR, STATE_LABEL, STATUS_KEYS, TABS, compact, discountOf, isSortKey, type SortKey } from "./products/common";
import { toast } from "./products/toast";
import FldSelect from "@/components/prime/FldSelect";

const VIEW_KEY = "catalog:products:view";
const DAY = 864e5;

type View = "table" | "grid";
interface Filters { q: string; status: string; cat: string; brand: string; sort: SortKey }

function readView(): View {
  try { return localStorage.getItem(VIEW_KEY) === "grid" ? "grid" : "table"; } catch { return "table"; }
}

function matches(p: EnrichedProduct, f: Filters): boolean {
  if (f.status !== "all") {
    if (["active", "draft", "archived"].includes(f.status)) { if (p.status !== f.status) return false; }
    else if (p.status === "archived" || p.state !== f.status) return false;
  }
  if (f.cat && p.catId !== f.cat) return false;
  if (f.brand && p.brandId !== f.brand) return false;
  const q = f.q.trim().toLowerCase();
  if (q) {
    const hay = [p.name, p.sku, p.tags.join(" "), brand(p.brandId)?.name, cat(p.catId)?.name, sub(p.subId)?.name].join(" ").toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

/** `rev` is the local change counter: the catalog db is mutated in place, so it is what tells React to recompute. */
function buildKpis(rev: number): Kpi[] {
  void rev;
  const all = allProducts(), live = all.filter((p) => p.status !== "archived");
  const act = all.filter((p) => p.status === "active").length, draft = all.filter((p) => p.status === "draft").length, arch = all.filter((p) => p.status === "archived").length;
  const low = live.filter((p) => p.state === "low").length, out = live.filter((p) => p.state === "out").length;
  const value = all.reduce((s, p) => s + p.stockValue, 0);
  const fresh = all.filter((p) => Date.now() - new Date(p.createdAt).getTime() < 30 * DAY).length;
  const growth = Array.from({ length: 8 }, (_, i) => all.filter((p) => new Date(p.createdAt).getTime() <= Date.now() - (7 - i) * 7 * DAY).length);
  return [
    { label: "Total products", value: all.length, icon: "ti-package", tone: "gold", delta: fresh ? `+${fresh} new` : "No new", deltaIcon: fresh ? "ti-trending-up" : "", trend: growth, note: "Added in the last 30 days" },
    { label: "Active & selling", value: act, icon: "ti-circle-check", tone: "sage", delta: pct(act, all.length) + "%", trend: [18, 19, 21, 20, 22, 24, 25], note: `${draft} drafts · ${arch} archived` },
    { label: "Inventory value", text: moneyShort(value), icon: "ti-coins", tone: "sky", delta: "+8.2%", deltaIcon: "ti-trending-up", trend: [41, 44, 43, 48, 52, 50, 56], note: "At cost, across 4 outlets" },
    { label: "Needs attention", value: low + out, icon: "ti-alert-triangle", tone: "clay", delta: `${out} out`, deltaTone: out ? "chip-down" : "chip-up", trend: [2, 3, 3, 4, 3, 5, 4], note: `${low} low stock · ${out} out of stock` },
  ];
}

const readAll = (rev: number): EnrichedProduct[] => { void rev; return allProducts(); };

function duplicate(id: string) {
  const src = getProduct(id);
  if (!src) return null;
  const copy = structuredClone(src);
  copy.id = nextId("product");
  copy.name = src.name + " (Copy)";
  copy.slug = slug(copy.name);
  let n = 1;
  do { copy.sku = `${src.sku}-C${n++}`; } while (db.products.some((p) => p.sku === copy.sku));
  copy.status = "draft";
  copy.channels = { ...copy.channels, online: false };
  copy.rating = 0; copy.reviews = 0; copy.sold = 0;
  copy.createdAt = copy.updatedAt = new Date().toISOString();
  if (copy.outlets) Object.keys(copy.outlets).forEach((k) => { copy.outlets![k] = 0; });
  db.products.unshift(copy);
  variantsOf(src.id).forEach((v) => db.variants.push({ ...structuredClone(v), id: nextId("variant"), productId: copy.id, sku: v.sku.replace(src.sku, copy.sku), outlets: { main: 0, mall: 0, airport: 0, online: 0 } }));
  save();
  return copy;
}

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [rev, bump] = useReducer((x: number) => x + 1, 0);
  const [filters, setFilters] = useState<Filters>(() => {
    const qp = (k: string) => params.get(k);
    const status = qp("status") || "";
    return {
      q: qp("q") || "",
      status: STATUS_KEYS.includes(status) ? status : "all",
      cat: db.categories.some((c) => c.id === qp("category")) ? (qp("category") as string) : "",
      brand: db.brands.some((b) => b.id === qp("brand")) ? (qp("brand") as string) : "",
      sort: "updated",
    };
  });
  const [qInput, setQInput] = useState(filters.q);
  const [view, setView] = useState<View>(readView);
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(() => (readView() === "grid" ? 12 : 10));
  const [quickId, setQuickId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const sel = useSelection();
  const tabsRef = useRef<HTMLDivElement>(null);

  const patch = (next: Partial<Filters>) => { setFilters((f) => ({ ...f, ...next })); setPage(1); };

  // search is debounced like the original (180 ms)
  useEffect(() => {
    if (qInput === filters.q) return;
    const t = setTimeout(() => { setFilters((f) => ({ ...f, q: qInput })); setPage(1); }, 180);
    return () => clearTimeout(t);
  }, [qInput, filters.q]);

  // keep category, brand, status and q in the address bar
  useEffect(() => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      const put = (k: string, v: string) => { if (v) next.set(k, v); else next.delete(k); };
      put("category", filters.cat); put("brand", filters.brand); put("status", filters.status === "all" ? "" : filters.status); put("q", filters.q);
      return next.toString() === prev.toString() ? prev : next;
    }, { replace: true });
  }, [filters.cat, filters.brand, filters.status, filters.q, setParams]);

  const all = readAll(rev);
  const list = all.filter((p) => matches(p, filters)).sort(SORTS[filters.sort] || SORTS.updated);
  const pages = Math.max(1, Math.ceil(list.length / per));
  const pg = Math.min(page, pages);
  const slice = list.slice((pg - 1) * per, pg * per);
  const filtersOn = !!(filters.q || filters.cat || filters.brand || filters.status !== "all" || filters.sort !== "updated");
  const kpis = buildKpis(rev);

  const countOf = (key: string) =>
    key === "all" ? all.length : ["active", "draft", "archived"].includes(key) ? all.filter((p) => p.status === key).length : all.filter((p) => p.status !== "archived" && p.state === key).length;

  const clearFilters = () => { setQInput(""); setFilters({ q: "", status: "all", cat: "", brand: "", sort: "updated" }); setPage(1); };
  const setSortCol = (k: string) => patch({ sort: (filters.sort === k + "-asc" ? k + "-desc" : k + "-asc") as SortKey });

  const setViewMode = (v: View) => {
    setView(v); setPer(v === "grid" ? 12 : 10); setPage(1);
    try { localStorage.setItem(VIEW_KEY, v); } catch { /* ignore */ }
  };

  async function removeProducts(ids: string[]): Promise<boolean> {
    const one = ids.length === 1 ? getProduct(ids[0]) : null;
    const ok = await confirmBox({
      title: one ? `Delete “${one.name}”?` : `Delete ${ids.length} products?`,
      message: "This also removes their variants and reviews. You can’t undo this.", confirm: one ? "Delete product" : `Delete ${ids.length} products`,
    });
    if (!ok) return false;
    ids.forEach(deleteProduct);
    save();
    sel.prune(db.products.map((p) => p.id));
    toast(one ? `“${one.name}” deleted` : `${ids.length} products deleted`, "danger");
    return true;
  }

  async function bulkAction(act: string, value?: string) {
    const ids = [...sel.ids] as string[];
    if (act === "delete") { if (await removeProducts(ids)) { sel.clear(); bump(); } return; }
    const status = ({ publish: "active", draft: "draft", archive: "archived" } as Record<string, string>)[act];
    ids.forEach((id) => {
      const p = getProduct(id);
      if (!p) return;
      if (status) { p.status = status; p.channels = { ...p.channels, online: status === "active" }; }
      if (act === "move" && value) { p.catId = value; p.subId = subsOf(value)[0]?.id || ""; }
      touch(p);
    });
    save();
    toast(act === "move" ? `${ids.length} products moved to ${cat(value || "")?.name}` : `${ids.length} products ${({ publish: "published", draft: "moved to draft", archive: "archived" } as Record<string, string>)[act]}`);
    sel.clear();
    bump();
  }

  function exportCsv() {
    const rows: (string | number | null | undefined)[][] = [["ID", "SKU", "Name", "Category", "Sub category", "Brand", "Price", "Compare at", "Cost", "Stock", "Status", "Rating", "Sold (30d)", "Updated"]];
    list.forEach((p) => rows.push([p.id, p.sku, p.name, cat(p.catId)?.name, sub(p.subId)?.name, brand(p.brandId)?.name, p.price, p.compare || "", p.cost, p.total, p.status, p.rating || "", p.sold, p.updatedAt.slice(0, 10)]));
    download(`products-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows));
    toast(`Exported ${list.length} products to CSV`, "info");
  }

  const doDuplicate = (id: string) => {
    const c = duplicate(id);
    if (c) { toast(`Duplicated as “${c.name}” (draft)`, "info"); bump(); }
  };
  const doDelete = async (id: string) => { if (await removeProducts([id])) { setQuickId(null); bump(); } };

  const pageIds = slice.map((p) => p.id);
  const allOnPage = pageIds.length > 0 && pageIds.every((id) => sel.has(id));
  const someOnPage = pageIds.some((id) => sel.has(id));

  return (
    <>
      <ModuleHero
        group="catalog" current="products" icon="ti-package" title="All Products"
        description="Search, filter and manage every product across your outlets. Edit prices, publish drafts, check stock and jump straight to variants or reviews."
        actions={(
          <>
            <button type="button" className="btn-soft" onClick={() => setImportOpen(true)}><i className="ti ti-file-import" />Import</button>
            <button type="button" className="btn-soft" onClick={exportCsv}><i className="ti ti-file-export" />Export</button>
            <Link to={all_routes.addProduct} className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25"><i className="ti ti-plus" />Add product</Link>
          </>
        )}
      />

      <KpiCards items={kpis} />

      <section className="oc rise rise-1" aria-label="Product list">
        <div className="space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div ref={tabsRef} className="tabs -ml-1" role="tablist" aria-label="Product status">
              {TABS.map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={filters.status === key} className={filters.status === key ? "is-active" : ""} onClick={() => patch({ status: key })}>
                  {label}<b>{countOf(key)}</b>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted" aria-live="polite">{list.length === all.length ? `${all.length} products` : `${list.length} of ${all.length} products match`}</p>
          </div>
          <div className="tb">
            <div className="sfld"><i className="ti ti-search" /><input type="search" className="fld" placeholder="Search name, SKU, brand or tag…" aria-label="Search products" autoComplete="off" value={qInput} onChange={(e) => setQInput(e.target.value)} /></div>
            <FldSelect className="fld fld-sm !w-auto max-w-[11rem]" aria-label="Filter by category" value={filters.cat} onChange={(e) => patch({ cat: e.target.value })}>
              <option value="">All categories</option>
              {db.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </FldSelect>
            <FldSelect className="fld fld-sm !w-auto max-w-[10rem]" aria-label="Filter by brand" value={filters.brand} onChange={(e) => patch({ brand: e.target.value })}>
              <option value="">All brands</option>
              {db.brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </FldSelect>
            <FldSelect className="fld fld-sm !w-auto" aria-label="Sort products" value={isSortKey(filters.sort) ? filters.sort : "updated"} onChange={(e) => patch({ sort: e.target.value as SortKey })}>
              <option value="updated">Recently updated</option>
              <option value="name-asc">Name A–Z</option>
              <option value="name-desc">Name Z–A</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="stock-asc">Stock: low to high</option>
              <option value="stock-desc">Stock: high to low</option>
              <option value="sold-desc">Best selling</option>
              <option value="rating-desc">Top rated</option>
            </FldSelect>
            <div className="ml-auto flex items-center gap-2">
              {filtersOn && <button type="button" className="btn-soft" onClick={clearFilters}><i className="ti ti-filter-off" />Clear</button>}
              <div className="view-toggle" role="group" aria-label="Layout">
                <button type="button" className={view === "table" ? "is-active" : ""} aria-pressed={view === "table"} aria-label="Table view" title="Table view" onClick={() => setViewMode("table")}><i className="ti ti-list" /></button>
                <button type="button" className={view === "grid" ? "is-active" : ""} aria-pressed={view === "grid"} aria-label="Grid view" title="Grid view" onClick={() => setViewMode("grid")}><i className="ti ti-layout-grid" /></button>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 empty:hidden">
            {filters.cat && <span className="filter-chip">Category: {cat(filters.cat)?.name}<button type="button" aria-label="Remove Category filter" onClick={() => patch({ cat: "" })}><i className="ti ti-x" /></button></span>}
            {filters.brand && <span className="filter-chip">Brand: {brand(filters.brand)?.name}<button type="button" aria-label="Remove Brand filter" onClick={() => patch({ brand: "" })}><i className="ti ti-x" /></button></span>}
          </div>
        </div>

        <div>
          {!list.length ? (
            <Empty
              icon="ti-package-off" title="No products found"
              text={filtersOn ? "Nothing matches the current filters. Try a different search or clear the filters." : "Your catalogue is empty. Add your first product to get started."}
              action={filtersOn
                ? <button type="button" className="btn-soft" onClick={clearFilters}><i className="ti ti-filter-off" />Clear filters</button>
                : <Link to={all_routes.addProduct} className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-plus" />Add product</Link>}
            />
          ) : view === "grid" ? (
            <div className="grid gap-4 px-4 pb-5 sm:grid-cols-2 sm:px-5 lg:grid-cols-3 xl:grid-cols-4">
              {slice.map((p) => <Card key={p.id} p={p} selected={sel.has(p.id)} onToggle={(on) => sel.toggle(p.id, on)} onView={() => setQuickId(p.id)} onDup={() => doDuplicate(p.id)} />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="tbl min-w-[58rem]">
                <thead>
                  <tr>
                    <th scope="col" className="w-10 !pr-0 pl-4">
                      <input
                        type="checkbox" className="cb" aria-label="Select all products on this page" checked={allOnPage}
                        ref={(el) => { if (el) el.indeterminate = someOnPage && !allOnPage; }}
                        onChange={(e) => sel.many(pageIds, e.target.checked)}
                      />
                    </th>
                    <SortHead label="Product" k="name" sort={filters.sort} onSort={setSortCol} />
                    <th scope="col">Category</th>
                    <SortHead label="Price" k="price" cls="num" sort={filters.sort} onSort={setSortCol} />
                    <SortHead label="Stock" k="stock" sort={filters.sort} onSort={setSortCol} />
                    <SortHead label="Sold / mo" k="sold" cls="num" sort={filters.sort} onSort={setSortCol} />
                    <th scope="col">Rating</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map((p) => <Row key={p.id} p={p} selected={sel.has(p.id)} onToggle={(on) => sel.toggle(p.id, on)} onView={() => setQuickId(p.id)} onDup={() => doDuplicate(p.id)} onDel={() => void doDelete(p.id)} />)}
                </tbody>
              </table>
            </div>
          )}
        </div>
        {list.length > 0 && (
          <div className="border-t border-line p-4 sm:px-5">
            <Pager
              page={pg} per={per} total={list.length} sizes={view === "grid" ? [12, 24, 48] : [10, 20, 50]}
              onChange={(s) => { setPage(s.page); setPer(s.per); tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }}
            />
          </div>
        )}
      </section>

      <BulkBar
        count={sel.size}
        actions={[
          { id: "publish", label: "Publish", icon: "ti-circle-check" },
          { id: "draft", label: "Draft", icon: "ti-pencil" },
          { id: "archive", label: "Archive", icon: "ti-archive" },
          { id: "move", label: "Move to category…", options: db.categories.map((c) => [c.id, c.name] as [string, string]) },
          { id: "delete", label: "Delete", icon: "ti-trash", danger: true },
        ]}
        onAction={(id, v) => void bulkAction(id, v)}
        onClear={sel.clear}
      />

      <QuickView id={quickId} rev={rev} onClose={() => setQuickId(null)} onDelete={(id) => void doDelete(id)} />
      <ImportDialog
        visible={importOpen} onClose={() => setImportOpen(false)}
        onImported={() => { patch({ status: "draft" }); bump(); }}
      />
    </>
  );
}

function SortHead({ label, k, cls = "", sort, onSort }: { label: string; k: string; cls?: string; sort: string; onSort: (k: string) => void }) {
  const on = sort.startsWith(k + "-");
  const asc = sort.endsWith("asc");
  return (
    <th scope="col" className={cls} aria-sort={on ? (asc ? "ascending" : "descending") : "none"}>
      <button type="button" className={`th-sort ${on ? "is-on" : ""}`} onClick={() => onSort(k)}>{label}<i className={`ti ${on ? (asc ? "ti-arrow-up" : "ti-arrow-down") : "ti-arrows-sort"}`} /></button>
    </th>
  );
}

interface ItemProps { p: EnrichedProduct; selected: boolean; onToggle: (on: boolean) => void; onView: () => void; onDup: () => void }

function Row({ p, selected, onToggle, onView, onDup, onDel }: ItemProps & { onDel: () => void }) {
  const c = cat(p.catId), s = sub(p.subId), b = brand(p.brandId), off = discountOf(p);
  return (
    <tr className={selected ? "is-selected" : ""}>
      <td className="w-10 !pr-0 pl-4"><input type="checkbox" className="cb" checked={selected} aria-label={`Select ${p.name}`} onChange={(e) => onToggle(e.target.checked)} /></td>
      <td>
        <div className="flex items-center gap-3">
          <Thumb image={p.image} tone={p.tone} icon={p.icon} />
          <div className="min-w-0">
            <Link to={`${all_routes.productDetails}?id=${p.id}`} className="block max-w-[15rem] truncate text-left text-[13px] font-bold text-ink hover:text-primary">{p.name}</Link>
            <p className="truncate text-[11px] text-muted">
              {p.sku}{b ? " · " + b.name : ""}
              {p.variantCount ? <> · <Link to={`${all_routes.productVariants}?product=${p.id}`} className="font-semibold text-primary hover:underline">{p.variantCount} variants</Link></> : null}
            </p>
          </div>
        </div>
      </td>
      <td>
        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold tone-${c ? c.tone : "gold"}`}><i className={`ti ${c ? c.icon : "ti-package"} text-sm`} style={{ color: "var(--tone)" }} />{c ? c.name : "—"}</span>
        <p className="text-[11px] text-muted">{s ? s.name : ""}</p>
      </td>
      <td className="num">
        <b className="text-[13px]">{money(p.price)}</b>
        {p.compare && p.compare > p.price ? <p className="text-[11px] text-muted"><s>{money(p.compare)}</s> <span className="font-bold text-emerald-700">-{off}%</span></p> : null}
      </td>
      <td>
        <div className="w-28">
          <div className="flex items-center justify-between text-[11px]"><b className="tabular-nums text-ink">{num(p.total)}</b><span className="font-semibold" style={{ color: STATE_COLOR[p.state] }}>{p.state === "ok" ? "" : STATE_LABEL[p.state]}</span></div>
          <StockBar total={p.total} reorder={p.reorder} max={Math.max(p.reorder * 4, 1)} />
        </div>
      </td>
      <td className="num">{num(p.sold)}</td>
      <td>
        {p.reviews
          ? <Link to={`${all_routes.productReviews}?product=${p.id}`} className="inline-flex items-center gap-1.5 text-xs hover:text-primary"><span className="text-amber-500">★</span><b>{p.rating.toFixed(1)}</b><span className="text-muted">({compact(p.reviews)})</span></Link>
          : <span className="text-xs text-muted">No reviews</span>}
      </td>
      <td><Chip status={p.status} /></td>
      <td>
        <div className="flex items-center justify-end gap-0.5 pr-2">
          <button type="button" className="ibtn" aria-label={`Quick view ${p.name}`} title="Quick view" onClick={onView}><i className="ti ti-eye" /></button>
          <Link to={`${all_routes.addProduct}?id=${p.id}`} className="ibtn" aria-label={`Edit ${p.name}`} title="Edit"><i className="ti ti-pencil" /></Link>
          <button type="button" className="ibtn" aria-label={`Duplicate ${p.name}`} title="Duplicate" onClick={onDup}><i className="ti ti-copy" /></button>
          <button type="button" className="ibtn is-danger" aria-label={`Delete ${p.name}`} title="Delete" onClick={onDel}><i className="ti ti-trash" /></button>
        </div>
      </td>
    </tr>
  );
}

function Card({ p, selected, onToggle, onView, onDup }: ItemProps) {
  const c = cat(p.catId), b = brand(p.brandId), off = discountOf(p);
  return (
    <article className={`pcard tone-${p.tone} ${selected ? "is-selected" : ""}`}>
      <div className="pcard-media">
        <ProductImage p={p} />
        <label className="pcard-check"><input type="checkbox" className="cb" checked={selected} aria-label={`Select ${p.name}`} onChange={(e) => onToggle(e.target.checked)} /></label>
        <span className="absolute right-2.5 top-2.5 rounded-full bg-surface/90 p-0.5 backdrop-blur"><Chip status={p.status} /></span>
        {off ? <span className="chip chip-solid-gold absolute bottom-2.5 left-2.5">-{off}%</span> : null}
        <div className="pcard-actions">
          <button type="button" className="ibtn" aria-label={`Quick view ${p.name}`} onClick={onView}><i className="ti ti-eye" /></button>
          <Link to={`${all_routes.addProduct}?id=${p.id}`} className="ibtn" aria-label={`Edit ${p.name}`}><i className="ti ti-pencil" /></Link>
          <button type="button" className="ibtn" aria-label={`Duplicate ${p.name}`} onClick={onDup}><i className="ti ti-copy" /></button>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="truncate text-[10.5px] font-bold uppercase tracking-wider text-muted">{c ? c.name : ""}{b ? " · " + b.name : ""}</p>
        <Link to={`${all_routes.productDetails}?id=${p.id}`} className="line-clamp-2 text-left text-sm font-bold leading-snug text-ink hover:text-primary">{p.name}</Link>
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          {p.reviews ? <><Stars rating={p.rating} /><b className="text-ink">{p.rating.toFixed(1)}</b>({compact(p.reviews)})</> : "No reviews yet"}
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div><b className="text-base text-ink">{money(p.price)}</b>{p.compare && p.compare > p.price ? <> <s className="text-[11px] text-muted">{money(p.compare)}</s></> : null}</div>
          <span className="text-[11px] font-semibold" style={{ color: STATE_COLOR[p.state] }}>{p.state === "ok" ? num(p.total) + " in stock" : STATE_LABEL[p.state]}</span>
        </div>
        <StockBar total={p.total} reorder={p.reorder} max={Math.max(p.reorder * 4, 1)} />
      </div>
    </article>
  );
}

function ProductImage({ p }: { p: EnrichedProduct }) {
  const src = imgOf(p.image);
  return src ? <img src={src} alt="" loading="lazy" /> : <i className={`ti ${p.icon}`} />;
}
