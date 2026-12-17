import { useCallback, useEffect, useLayoutEffect, useReducer, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { allProducts, brand, cat, db, logMove, outletsTotal, product as getProduct, setItemTotal, stockState, variantsOf, type Variant } from "@/core/data/catalog";
import { money, moneyShort, num, plural } from "@/utils/format";
import { confirmBox } from "@/components/prime/ConfirmBox";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import Switch from "@/components/ui/Switch";
import Thumb from "@/components/ui/Thumb";
import { useSelection } from "@/hooks/useSelection";
import ModuleHero from "@/components/module/ModuleHero";
import { persist, toast } from "./panel/toast";
import GenerateDialog from "./variants/GenerateDialog";
import StockMatrix from "./variants/StockMatrix";
import { optName, STATE_COLOR, STATE_LABEL } from "./variants/constants";
import { OptChips } from "./variants/parts";
import FldSelect from "@/components/prime/FldSelect";

type Field = "sku" | "price" | "stock" | "enabled";
type Draft = Partial<Record<Field, string | number | boolean>>;

const orig = (v: Variant, f: Field): string | number | boolean => (f === "stock" ? outletsTotal(v.outlets) : f === "enabled" ? v.status !== "inactive" : v[f]);

function buildKpis(): Kpi[] {
  const vs = db.variants, prods = new Set(vs.map((v) => v.productId)).size;
  const low = vs.filter((v) => stockState(outletsTotal(v.outlets), v.reorder ?? 0) !== "ok").length;
  const units = vs.reduce((s, v) => s + outletsTotal(v.outlets), 0), value = vs.reduce((s, v) => s + outletsTotal(v.outlets) * v.price, 0);
  return [
    { label: "Total variants", value: vs.length, icon: "ti-versions", tone: "gold", delta: `${(vs.length / (prods || 1)).toFixed(1)} per product`, deltaTone: "chip-sky", trend: [48, 56, 62, 70, 76, 84, 92], note: "Every sellable option combination" },
    { label: "Products with options", value: prods, icon: "ti-package", tone: "sky", delta: `of ${db.products.length}`, deltaTone: "chip-sky", trend: [8, 9, 10, 11, 12, 13, 14], note: `${db.products.length - prods} sold as a single item` },
    { label: "Need restocking", value: low, icon: "ti-alert-triangle", tone: "clay", delta: low ? "Low or out" : "All healthy", deltaTone: low ? "chip-gold" : "chip-up", trend: [3, 4, 4, 6, 5, 7, 6], note: "Variants at or below reorder point" },
    { label: "Variant stock value", text: moneyShort(value), icon: "ti-coins", tone: "sage", delta: `${num(units)} units`, deltaTone: "chip-sky", trend: [30, 34, 33, 38, 41, 44, 47], note: "At selling price" },
  ];
}

/** Product Variants: product picker, inline-editable variant table with draft / save bar, bulk edit, stock matrix and a variant generator. */
export default function ProductVariants() {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  const [params, setParams] = useSearchParams();
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [draft] = useState(() => new Map<string, Draft>());
  const selection = useSelection();

  const [selectedId, setSelectedId] = useState(() => {
    const want = params.get("product") || "";
    if (getProduct(want)) return want;
    return allProducts().find((p) => p.variantCount)?.id ?? "";
  });
  const [filter, setFilter] = useState<"with" | "without">(() => {
    const sp = getProduct(selectedId);
    return sp && !variantsOf(sp.id).length ? "without" : "with";
  });
  const [tab, setTab] = useState<"table" | "matrix">("table");
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [bkOp, setBkOp] = useState("price-set");
  const [bkVal, setBkVal] = useState("");
  const [invalid, setInvalid] = useState<{ id: string; f: Field } | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [gen, setGen] = useState<{ open: boolean; pid: string }>({ open: false, pid: "" });
  const [cells] = useState(() => new Map<string, HTMLInputElement>());
  const [rows] = useState(() => new Map<string, HTMLTableRowElement>());

  useEffect(() => {
    const t = setTimeout(() => setQ(input), 140);
    return () => clearTimeout(t);
  }, [input]);

  useEffect(() => {
    setParams(selectedId ? { product: selectedId } : {}, { replace: true });
  }, [selectedId, setParams]);

  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (draft.size) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [draft]);

  /* ---------------- draft helpers ---------------- */
  const cur = (v: Variant, f: Field) => { const d = draft.get(v.id); return d && f in d ? d[f] as string | number | boolean : orig(v, f); };
  const setDraft = (v: Variant, f: Field, value: string | number | boolean) => {
    const d = { ...(draft.get(v.id) || {}) };
    if (String(value) === String(orig(v, f))) delete d[f]; else d[f] = value;
    if (Object.keys(d).length) draft.set(v.id, d); else draft.delete(v.id);
  };
  const stockOf = (v: Variant) => Number(cur(v, "stock")) || 0;
  const stateOf = (v: Variant) => stockState(Math.max(0, stockOf(v)), v.reorder ?? 0);

  /* ---------------- data ---------------- */
  const all = allProducts();
  const withV = all.filter((p) => p.variantCount), without = all.filter((p) => !p.variantCount && p.status !== "archived");
  const needle = q.trim().toLowerCase();
  const list = (filter === "with" ? withV : without).filter((p) => !needle || (p.name + " " + p.sku).toLowerCase().includes(needle));
  const raw = getProduct(selectedId);
  const p = raw ? all.find((x) => x.id === raw.id) : undefined;
  const vs = p ? variantsOf(p.id) : [];

  // jump-to-variant from the matrix: switch to the table, then scroll, flash and focus the stock cell
  useLayoutEffect(() => {
    if (!flashId || tab !== "table") return;
    const tr = rows.get(flashId);
    if (!tr) return;
    tr.scrollIntoView({ behavior: "smooth", block: "center" });
    cells.get(`${flashId}:stock`)?.focus({ preventScroll: true });
    const t = setTimeout(() => setFlashId(null), 1800);
    return () => clearTimeout(t);
  }, [flashId, tab, cells, rows]);

  const refresh = useCallback(() => bump(), []);

  /* ---------------- actions ---------------- */
  const pick = async (id: string) => {
    if (id === selectedId) return;
    if (draft.size && !(await confirmBox({ title: "Discard unsaved changes?", message: `You have ${plural(draft.size, "edited variant")} that haven’t been saved. Switching products will discard them.`, confirm: "Discard and switch", tone: "warning", icon: "ti-arrow-back-up" }))) return;
    draft.clear(); selection.clear(); setSelectedId(id); setTab("table"); refresh();
  };

  const bad = (id: string, f: Field, msg: string) => {
    setInvalid({ id, f });
    const el = cells.get(`${id}:${f}`);
    if (el) { el.focus(); el.scrollIntoView({ block: "center", behavior: "smooth" }); }
    toast(msg, "warning");
  };

  const saveDraft = () => {
    const byId = new Map(db.variants.map((v) => [v.id, v]));
    const taken = new Map<string, string>();
    db.variants.forEach((v) => taken.set(v.sku, v.id));
    db.products.forEach((x) => taken.set(x.sku, x.id));
    const nextSkus = new Set<string>();
    for (const [id, d] of draft) {
      if (d.sku !== undefined) {
        const s = String(d.sku).trim().toUpperCase();
        if (!s) return bad(id, "sku", "A variant needs a SKU.");
        if ((taken.has(s) && taken.get(s) !== id) || nextSkus.has(s)) return bad(id, "sku", `SKU ${s} is already used.`);
        nextSkus.add(s);
      }
      if (d.price !== undefined && !(Number(d.price) >= 0 && String(d.price).trim() !== "")) return bad(id, "price", "Enter a price of 0 or more.");
      if (d.stock !== undefined && !(Number(d.stock) >= 0 && Number.isInteger(Number(d.stock)) && String(d.stock).trim() !== "")) return bad(id, "stock", "Stock must be a whole number, 0 or more.");
    }
    const count = draft.size;
    for (const [id, d] of draft) {
      const v = byId.get(id);
      const prod = v && getProduct(v.productId);
      if (!v || !prod) continue;
      if (d.sku !== undefined) v.sku = String(d.sku).trim().toUpperCase();
      if (d.price !== undefined) v.price = Number(d.price);
      if (d.enabled !== undefined) v.status = d.enabled ? "active" : "inactive";
      if (d.stock !== undefined) {
        const before = outletsTotal(v.outlets), after = Number(d.stock);
        setItemTotal(v.outlets, after);
        logMove({ type: "adjust", sku: v.sku, name: prod.name, qty: after - before, outlet: "main", ref: "ADJ", note: "Edited on Variants page" });
      }
      prod.updatedAt = new Date().toISOString();
    }
    draft.clear(); persist(); toast(`${plural(count, "variant")} saved`); refresh();
  };

  const applyBulk = () => {
    const n = Number(bkVal);
    if (bkVal === "" || Number.isNaN(n)) { toast("Enter a value to apply.", "info"); return; }
    if (bkOp === "price-set" && n < 0) { toast("Price can’t be negative.", "warning"); return; }
    if (bkOp === "price-pct" && n <= -100) { toast("A cut of 100% or more would make the price zero.", "warning"); return; }
    if (bkOp === "stock-set" && (n < 0 || !Number.isInteger(n))) { toast("Stock must be a whole number, 0 or more.", "warning"); return; }
    if (bkOp === "stock-add" && !Number.isInteger(n)) { toast("Use a whole number of units.", "warning"); return; }
    const picked = variantsOf(selectedId).filter((v) => selection.has(v.id));
    picked.forEach((v) => {
      if (bkOp === "price-set") setDraft(v, "price", Math.round(n));
      if (bkOp === "price-pct") setDraft(v, "price", Math.max(0, Math.round(Number(cur(v, "price")) * (1 + n / 100))));
      if (bkOp === "stock-set") setDraft(v, "stock", n);
      if (bkOp === "stock-add") setDraft(v, "stock", Math.max(0, stockOf(v) + n));
    });
    toast(`Applied to ${plural(picked.length, "variant")}. Review, then save.`, "info");
    refresh();
  };

  const deleteVariants = async (ids: string[]) => {
    const one = ids.length === 1 ? db.variants.find((v) => v.id === ids[0]) : null;
    if (!(await confirmBox({ title: one ? `Delete “${Object.values(one.options).join(" / ")}”?` : `Delete ${ids.length} variants?`, message: "Their stock goes with them. You can’t undo this.", confirm: one ? "Delete variant" : `Delete ${ids.length} variants` }))) return;
    const pid = selectedId;
    db.variants = db.variants.filter((v) => !ids.includes(v.id));
    ids.forEach((id) => draft.delete(id));
    selection.many(ids, false);
    const prod = getProduct(pid);
    if (prod && !variantsOf(pid).length && !prod.outlets) prod.outlets = { main: 0, mall: 0, airport: 0, online: 0 };
    persist(); toast(one ? "Variant deleted" : `${ids.length} variants deleted`, "danger"); refresh();
  };

  const bulkToggle = (on: boolean) => {
    const ids = [...selection.ids] as string[];
    variantsOf(selectedId).filter((v) => selection.has(v.id)).forEach((v) => setDraft(v, "enabled", on));
    toast(`${plural(ids.length, "variant")} ${on ? "enabled" : "disabled"}. Review, then save.`, "info"); refresh();
  };

  const onCell = (v: Variant, f: Field, value: string | boolean) => {
    if (invalid && invalid.id === v.id && invalid.f === f) setInvalid(null);
    setDraft(v, f, value); refresh();
  };

  const openGen = (pid?: string) => setGen({ open: true, pid: pid || selectedId || db.products.find((x) => x.status !== "archived")?.id || "" });

  const prices = vs.map((v) => Number(cur(v, "price")) || 0);
  const total = vs.reduce((s, v) => s + stockOf(v), 0);
  const keys = vs.length ? Object.keys(vs[0].options) : [];
  const b = p ? brand(p.brandId) : undefined, c = p ? cat(p.catId) : undefined;
  const ids = vs.map((v) => v.id);
  const nSel = ids.filter((id) => selection.has(id)).length;
  const selCount = selection.size;

  return (
    <div className="space-y-5">
      <ModuleHero
        group="catalog"
        groupTo="products"
        current="productVariants"
        icon="ti-versions"
        title="Product Variants"
        description="Every size, color and flavor of a product, with its own SKU, price and stock. Edit inline, apply changes in bulk, and spot gaps in the stock matrix."
        actions={<>
          <Link to={all_routes.productAttributes} className="btn-soft"><i className="ti ti-adjustments-horizontal" />Attributes</Link>
          <button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={() => openGen()}><i className="ti ti-wand" />Generate variants</button>
        </>}
      />

      <KpiCards items={buildKpis()} animate={false} />

      <div className="grid gap-5 xl:grid-cols-[21rem_minmax(0,1fr)]">
        {/* sticky lives on a plain wrapper: .oc sets position:relative, which would cancel it */}
        <div className="min-w-0 self-start xl:sticky xl:top-24">
          <section className="oc rise rise-1 p-4" aria-labelledby="pk-title">
            <div className="oc-head px-1"><h2 id="pk-title" className="oc-title">Products</h2><span className="chip chip-muted">{list.length}</span></div>
            <div className="sfld mt-3 !max-w-none"><i className="ti ti-search" /><input type="search" className="fld" placeholder="Search products…" aria-label="Search products" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} /></div>
            <div className="tabs mt-2" role="tablist" aria-label="Variant filter">
              {([["with", "With variants", withV.length], ["without", "No variants", without.length]] as const).map(([k, l, n]) => (
                <button key={k} type="button" role="tab" aria-selected={filter === k} className={filter === k ? "is-active" : ""} onClick={() => setFilter(k)}>{l}<b>{n}</b></button>
              ))}
            </div>
            <ul className="mt-2 max-h-[34rem] space-y-2 overflow-y-auto pr-1" aria-label="Product list">
              {list.length === 0 && <li className="py-8 text-center text-xs text-muted">No products here.</li>}
              {list.map((x) => (
                <li key={x.id}>
                  <button type="button" className={`li-row tone-${x.tone} ${x.id === selectedId ? "is-active" : ""}`} aria-pressed={x.id === selectedId} onClick={() => pick(x.id)}>
                    <Thumb image={x.image} tone={x.tone} icon={x.icon} size="2.6rem" />
                    <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{x.name}</p><p className="text-[11px] text-muted">{x.variantCount ? `${plural(x.variantCount, "variant")} · ${num(x.total)} in stock` : "Single item · no options"}</p></div>
                    {x.variantCount ? <span className="size-2.5 shrink-0 rounded-full" style={{ background: STATE_COLOR[x.state] }} title={STATE_LABEL[x.state]} /> : <i className="ti ti-plus text-muted" />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="min-w-0 space-y-5" aria-live="polite">
          {!p ? (
            <section className="oc p-5">
              <Empty icon="ti-versions" title="Pick a product" text="Choose a product on the left to manage its variants, or generate variants for a new one."
                action={<button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => openGen()}><i className="ti ti-wand" />Generate variants</button>} />
            </section>
          ) : (
            <>
              <section className="oc rise p-5 sm:p-6" aria-label={p.name}>
                <div className="flex flex-wrap items-center gap-4">
                  <Thumb image={p.image} tone={p.tone} icon={p.icon} size="3.5rem" />
                  <div className="min-w-0 flex-1"><h2 className="truncate text-lg font-extrabold text-ink">{p.name}</h2><p className="text-xs text-muted">{p.sku}{b ? " · " + b.name : ""}{c ? " · " + c.name : ""}</p></div>
                  <div className="flex flex-wrap gap-2">
                    <Link to={`${all_routes.productDetails}?id=${p.id}`} className="btn-soft"><i className="ti ti-zoom-scan" />Details</Link>
                    <Link to={`${all_routes.addProduct}?id=${p.id}`} className="btn-soft"><i className="ti ti-pencil" />Edit product</Link>
                    <Link to={`${all_routes.inventory}?q=${encodeURIComponent(p.sku)}`} className="btn-soft"><i className="ti ti-building-warehouse" />Stock</Link>
                    <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => openGen(p.id)}><i className="ti ti-wand" />{vs.length ? "Add variants" : "Set up variants"}</button>
                  </div>
                </div>
                {vs.length > 0 && (
                  <dl className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                    <div className="row-tint tone-gold py-2.5"><dt className="text-[10px] text-muted">Variants</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{vs.length}</dd></div>
                    <div className="row-tint tone-sage py-2.5"><dt className="text-[10px] text-muted">Price range</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{Math.min(...prices) === Math.max(...prices) ? money(prices[0]) : money(Math.min(...prices)) + " – " + money(Math.max(...prices))}</dd></div>
                    <div className="row-tint tone-sky py-2.5"><dt className="text-[10px] text-muted">Total stock</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{num(total)}</dd></div>
                    <div className="row-tint tone-plum py-2.5"><dt className="text-[10px] text-muted">Options</dt><dd className="truncate px-1 text-sm font-extrabold text-ink">{keys.map(optName).join(" × ")}</dd></div>
                  </dl>
                )}
              </section>

              {!vs.length ? (
                <section className="oc rise rise-1 p-5">
                  <Empty icon="ti-versions" title="No variants yet" text="This product is sold as a single item. Add options like color or size to give each combination its own SKU, price and stock."
                    action={<button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => openGen(p.id)}><i className="ti ti-wand" />Set up variants</button>} />
                </section>
              ) : (
                <section className="oc rise rise-1" aria-label="Variants">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
                    <div className="seg" role="tablist" aria-label="View">
                      <button type="button" role="tab" aria-selected={tab === "table"} className={`${tab === "table" ? "is-active" : ""} !inline-flex items-center gap-1.5`} onClick={() => setTab("table")}><i className="ti ti-table" />Table</button>
                      <button type="button" role="tab" aria-selected={tab === "matrix"} className={`${tab === "matrix" ? "is-active" : ""} !inline-flex items-center gap-1.5`} onClick={() => setTab("matrix")}><i className="ti ti-grid-dots" />Stock matrix</button>
                    </div>
                    <p className="text-xs text-muted">{tab === "table" ? "Edit any cell, then save once. Changed rows are highlighted." : "Stock level for every option combination."}</p>
                  </div>
                  {tab === "table" ? (
                    <>
                      {selCount > 0 && (
                        <div className="px-4 pb-3 sm:px-5">
                          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-primary/30 bg-primary/5 p-2.5">
                            <b className="px-1 text-xs text-ink">{selCount} selected</b>
                            <FldSelect className="fld fld-sm !w-auto" aria-label="Bulk action" value={bkOp} onChange={(e) => setBkOp(e.target.value)}>
                              <option value="price-set">Set price to ₹</option><option value="price-pct">Change price by %</option><option value="stock-set">Set stock to</option><option value="stock-add">Add / remove stock</option>
                            </FldSelect>
                            <input type="number" step={1} className="fld fld-sm !w-28 tabular-nums" placeholder="Value" aria-label="Bulk value" value={bkVal} onChange={(e) => setBkVal(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyBulk(); } }} />
                            <button type="button" className="btn-primary !rounded-lg !px-3 !py-1.5" onClick={applyBulk}>Apply</button>
                            <span className="ml-auto flex flex-wrap gap-1.5">
                              <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={() => bulkToggle(true)}><i className="ti ti-eye" />Enable</button>
                              <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={() => bulkToggle(false)}><i className="ti ti-eye-off" />Disable</button>
                              <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px] !text-[#c4402a]" onClick={() => deleteVariants([...selection.ids] as string[])}><i className="ti ti-trash" />Delete</button>
                              <button type="button" className="ibtn !size-8" aria-label="Clear selection" onClick={() => selection.clear()}><i className="ti ti-x" /></button>
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="overflow-x-auto">
                        <table className="tbl min-w-[44rem]">
                          <thead>
                            <tr>
                              <th scope="col" className="w-10 !pr-0 pl-4">
                                <input type="checkbox" className="cb" aria-label="Select all variants" checked={nSel > 0 && nSel === ids.length}
                                  ref={(el) => { if (el) el.indeterminate = nSel > 0 && nSel < ids.length; }}
                                  onChange={(e) => selection.many(ids, e.target.checked)} />
                              </th>
                              <th scope="col">Variant</th><th scope="col">SKU</th><th scope="col" className="num">Price (₹)</th><th scope="col" className="num">Stock</th><th scope="col">Enabled</th><th scope="col"><span className="sr-only">Actions</span></th>
                            </tr>
                          </thead>
                          <tbody>
                            {vs.map((v) => {
                              const dirty = draft.has(v.id), sel = selection.has(v.id), en = cur(v, "enabled") as boolean, st = stateOf(v);
                              const inv = (f: Field) => (invalid && invalid.id === v.id && invalid.f === f ? " is-invalid" : "");
                              const reg = (f: Field) => (el: HTMLInputElement | null) => { if (el) cells.set(`${v.id}:${f}`, el); else cells.delete(`${v.id}:${f}`); };
                              return (
                                <tr key={v.id} ref={(el) => { if (el) rows.set(v.id, el); else rows.delete(v.id); }} className={`${dirty ? "is-dirty" : ""} ${sel ? "is-selected" : ""} ${en ? "" : "opacity-60"} ${flashId === v.id ? "flash-row" : ""}`}>
                                  <td className="w-10 !pr-0 pl-4"><input type="checkbox" className="cb" checked={sel} onChange={(e) => selection.toggle(v.id, e.target.checked)} aria-label={`Select ${Object.values(v.options).join(" ")}`} /></td>
                                  <td><div className="flex flex-wrap gap-1"><OptChips v={v} /></div></td>
                                  <td><input ref={reg("sku")} className={`cell-in is-text uppercase${inv("sku")}`} value={String(cur(v, "sku"))} onChange={(e) => onCell(v, "sku", e.target.value)} aria-label="SKU" /></td>
                                  <td className="num"><input ref={reg("price")} type="number" min={0} step={1} className={`cell-in${inv("price")}`} value={String(cur(v, "price"))} onChange={(e) => onCell(v, "price", e.target.value)} aria-label="Price" /></td>
                                  <td className="num"><div className="flex items-center justify-end gap-2"><span className="dot" style={{ color: STATE_COLOR[st] } as CSSProperties} title={STATE_LABEL[st]} /><input ref={reg("stock")} type="number" min={0} step={1} className={`cell-in !w-[4.5rem]${inv("stock")}`} value={String(cur(v, "stock"))} onChange={(e) => onCell(v, "stock", e.target.value)} aria-label="Stock" /></div></td>
                                  <td><Switch checked={en} onChange={(on) => onCell(v, "enabled", on)} label="Enabled" /></td>
                                  <td><button type="button" className="ibtn is-danger" aria-label="Delete variant" title="Delete" onClick={() => deleteVariants([v.id])}><i className="ti ti-trash" /></button></td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div className="p-4 sm:p-5">
                        <div className="savebar !static" hidden={draft.size === 0}>
                          <p className="flex items-center gap-2 text-xs font-semibold text-ink"><i className="ti ti-pencil-exclamation text-amber-600" /><span>{plural(draft.size, "variant")} with unsaved changes</span></p>
                          <div className="flex gap-2">
                            <button type="button" className="btn-soft" onClick={() => { draft.clear(); refresh(); toast("Changes discarded", "info"); }}><i className="ti ti-arrow-back-up" />Discard</button>
                            <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={saveDraft}><i className="ti ti-device-floppy" />Save changes</button>
                          </div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="px-4 pb-5 sm:px-5">
                      <StockMatrix vs={vs} stockOf={stockOf} stateOf={stateOf} onGoto={(id) => { setTab("table"); setFlashId(id); }} />
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>

      <GenerateDialog visible={gen.open} initialPid={gen.pid} onHide={() => setGen({ ...gen, open: false })}
        onCreated={(pid) => { setSelectedId(pid); setFilter("with"); setTab("table"); refresh(); }} />
    </div>
  );
}
