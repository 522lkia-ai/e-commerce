import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import {
  db, save, OUTLETS, SAMPLE_IMAGES, cat, sub, subsOf, brand, product as getProduct, variantsOf, nextId, touch, slug,
  outletsTotal, setItemTotal, logMove, deleteProduct, combos, optKey, attrByKey, comboKey, img,
  type Product, type Variant,
} from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { flash } from "@/core/ui/flash";
import { confirmBox } from "@/components/prime/ConfirmBox";
import Chip from "@/components/ui/Chip";
import FormField from "@/components/ui/FormField";
import Switch from "@/components/ui/Switch";
import { money, plural } from "@/utils/format";
import { htmlToText, sanitizeHtml } from "@/utils/html";
import { imageToDataUrl } from "@/utils/image";
import RichEditor from "./addProduct/RichEditor";
import ModuleHero from "@/components/module/ModuleHero";
import FldSelect, { type FldSelectHandle } from "@/components/prime/FldSelect";

const MAX_IMAGES = 6;
const MAX_VARIANTS = 100;
const CIRC = 119.38;

type Ext = Product & { priceInclTax?: boolean; backorder?: boolean };
type VarRow = { key: string; options: Record<string, string>; sku: string; price: string | number; stock: string | number; enabled: boolean; id: string | null };
type Sel = Record<string, Set<string>>;

interface Fields {
  name: string; sku: string; barcode: string; price: string; compare: string; cost: string; tax: string; incl: boolean;
  reorder: string; backorder: boolean; weight: string; l: string; w: string; h: string; ship: string;
  seoTitle: string; seoDesc: string; slug: string; catId: string; subId: string; brandId: string;
  status: string; chPos: boolean; chOnline: boolean; chMarket: boolean;
}

const SECTIONS: Array<[id: string, label: string, icon: string]> = [
  ["sec-basic", "Basics", "ti-file-text"], ["sec-media", "Media", "ti-photo"], ["sec-pricing", "Pricing", "ti-currency-rupee"],
  ["sec-inventory", "Inventory", "ti-building-warehouse"], ["sec-variants", "Variants", "ti-versions"],
  ["sec-shipping", "Shipping", "ti-truck-delivery"], ["sec-seo", "SEO", "ti-search"],
];

const numOrNull = (v: string): number | null => (v === "" ? null : Number(v));
const taxRate = (c: string) => Number(String(c).replace("gst-", "")) || 0;
const attrList = () => db.attributes.filter((a) => a.variants && a.values.length);
const comboCount = (sel: Sel) => attrList().filter((a) => sel[a.id]?.size).reduce((n, a) => n * sel[a.id].size, 1);
const intStock = (v: string | number) => Math.max(0, Math.floor(Number(v) || 0));

function generateSku(catId: string, subId: string, editingId?: string): string {
  const c = cat(catId), s = sub(subId);
  const a = ((c && c.name) || "PRD").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase().padEnd(3, "X");
  const b = ((s && s.name) || "GN").replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase().padEnd(2, "X");
  const taken = new Set([...db.products.filter((p) => p.id !== editingId).map((p) => p.sku), ...db.variants.map((v) => v.sku)]);
  let sku: string;
  do { sku = `${a}-${b}-${100 + Math.floor(Math.random() * 900)}`; } while (taken.has(sku));
  return sku;
}

function SectionHead({ n, id, title, sub: subtitle, children }: { n: number; id: string; title: string; sub: string; children?: ReactNode }) {
  return (
    <div className="section-head">
      <span className="section-num">{n}</span>
      <div><h2 id={id} className="oc-title">{title}</h2><p className="text-[11px] text-muted">{subtitle}</p></div>
      {children}
    </div>
  );
}

export default function AddProduct() {
  const [params] = useSearchParams();
  const id = params.get("id");
  return <ProductForm key={id ?? "new"} editing={getProduct(id ?? "")} idGiven={params.has("id")} initialCategory={params.get("category") ?? ""} />;
}

interface PersistInput {
  editing: Ext | undefined; f: Fields; subVal: string; tags: string[]; images: string[]; stock: Record<string, string>;
  hasVar: boolean; rows: VarRow[]; html: string;
}

/** Writes the form into the catalog db (product, variants, stock movements). Caller saves and navigates. */
function persistProduct({ editing, f, subVal, tags, images, stock, hasVar, rows, html }: PersistInput, target: string): Ext {
  const now = new Date().toISOString();
  const cc = cat(f.catId) as NonNullable<ReturnType<typeof cat>>, ss = sub(subVal);
  const p: Ext = editing || ({ id: nextId("product"), rating: 0, reviews: 0, sold: 0, createdAt: now } as Ext);
  const wasNew = !editing;
  const sku = f.sku.trim().toUpperCase() || generateSku(f.catId, subVal, editing?.id);
  const priceN = Number(f.price) || 0;

  Object.assign(p, {
    name: f.name.trim(), slug: slug(f.slug) || slug(f.name), sku, barcode: f.barcode.trim(),
    desc: htmlToText(html) ? sanitizeHtml(html) : "",
    catId: cc.id, subId: ss ? ss.id : "", brandId: f.brandId, tags: [...tags],
    price: priceN, compare: numOrNull(f.compare) || null, cost: numOrNull(f.cost) || 0, taxClass: f.tax, priceInclTax: f.incl,
    reorder: Math.max(0, Math.floor(Number(f.reorder) || 0)), backorder: f.backorder,
    weight: numOrNull(f.weight) || 0, dims: [numOrNull(f.l) || 0, numOrNull(f.w) || 0, numOrNull(f.h) || 0], shipClass: f.ship,
    seo: { title: f.seoTitle.trim(), desc: f.seoDesc.trim() },
    channels: { pos: f.chPos, online: f.chOnline, market: f.chMarket },
    images: [...images], image: images[0] || "", icon: (ss && ss.icon) || cc.icon, tone: cc.tone, status: target === "keep" ? f.status : target,
  });
  touch(p);

  if (!hasVar) {
    // plain product: stock comes from the outlet inputs; variants (if it had any) are dropped
    db.variants = db.variants.filter((v) => v.productId !== p.id);
    const next: Record<string, number> = {}, prev = p.outlets || {};
    OUTLETS.forEach((o) => { next[o.id] = intStock(stock[o.id] ?? 0); });
    OUTLETS.forEach((o) => {
      const diff = (next[o.id] || 0) - (prev[o.id] || 0);
      if (diff) logMove({ type: wasNew ? "receive" : "adjust", sku, name: p.name, qty: diff, outlet: o.id, ref: wasNew ? "OPEN" : "ADJ", note: wasNew ? "Opening stock" : "Edited on product form" });
    });
    p.outlets = next;
  } else {
    delete p.outlets;
    const existing = new Map(variantsOf(p.id).map((v) => [v.id, v]));
    const kept = new Set<string>();
    rows.forEach((r) => {
      const st = intStock(r.stock);
      const vsku = r.sku.trim().toUpperCase() || `${sku}-${Object.values(r.options).map((v) => String(v).replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase()).join("-")}`;
      const vprice = r.price === "" ? priceN : Number(r.price);
      let v: Variant | undefined = r.id ? existing.get(r.id) : undefined;
      if (v) {
        const before = outletsTotal(v.outlets);
        Object.assign(v, { sku: vsku, price: vprice, status: r.enabled ? "active" : "inactive" });
        if (st !== before) { setItemTotal(v.outlets, st); logMove({ type: "adjust", sku: vsku, name: p.name, qty: st - before, outlet: "main", ref: "ADJ", note: "Edited on product form" }); }
      } else {
        v = { id: nextId("variant"), productId: p.id, options: r.options, sku: vsku, price: vprice, barcode: "", status: r.enabled ? "active" : "inactive", outlets: { main: st, mall: 0, airport: 0, online: 0 }, reorder: Math.max(2, Math.round(p.reorder / rows.length)) };
        db.variants.push(v);
        if (st) logMove({ type: "receive", sku: vsku, name: p.name, qty: st, outlet: "main", ref: "OPEN", note: "Opening stock" });
      }
      kept.add(v.id);
    });
    db.variants = db.variants.filter((v) => v.productId !== p.id || kept.has(v.id));
  }

  if (wasNew) db.products.unshift(p);
  return p;
}

function initialFields(p: Ext | undefined, categoryParam: string): Fields {
  const catId = p ? p.catId : db.categories.some((c) => c.id === categoryParam) ? categoryParam : "";
  return {
    name: p?.name ?? "", sku: p?.sku ?? "", barcode: p?.barcode ?? "",
    price: p ? String(p.price) : "", compare: p?.compare ? String(p.compare) : "", cost: p?.cost ? String(p.cost) : "",
    tax: p?.taxClass || "gst-18", incl: !!p?.priceInclTax, reorder: p ? String(p.reorder) : "10", backorder: !!p?.backorder,
    weight: p?.weight ? String(p.weight) : "", l: p?.dims?.[0] ? String(p.dims[0]) : "", w: p?.dims?.[1] ? String(p.dims[1]) : "", h: p?.dims?.[2] ? String(p.dims[2]) : "",
    ship: p?.shipClass || "standard", seoTitle: p?.seo?.title ?? "", seoDesc: p?.seo?.desc ?? "", slug: p?.slug ?? "",
    catId, subId: p?.subId ?? "", brandId: p?.brandId ?? "", status: p?.status ?? "draft",
    chPos: p ? !!p.channels?.pos : true, chOnline: p ? !!p.channels?.online : false, chMarket: p ? !!p.channels?.market : false,
  };
}

function ProductForm({ editing, idGiven, initialCategory }: { editing: Ext | undefined; idGiven: boolean; initialCategory: string }) {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const descRef = useRef<HTMLDivElement>(null);
  const catRef = useRef<FldSelectHandle>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const dirty = useRef(false);
  const warned = useRef(false);

  const initial = useMemo(() => {
    const vs = editing ? variantsOf(editing.id) : [];
    const sel: Sel = {};
    vs.forEach((v) => Object.entries(v.options).forEach(([k, val]) => {
      const a = attrByKey(k);
      if (a) (sel[a.id] = sel[a.id] || new Set()).add(val);
    }));
    const rows: VarRow[] = vs.map((v) => ({ key: comboKey(v.options), options: v.options, sku: v.sku, price: v.price, stock: outletsTotal(v.outlets), enabled: v.status !== "inactive", id: v.id }));
    const stock: Record<string, string> = {};
    OUTLETS.forEach((o) => { stock[o.id] = String(editing?.outlets?.[o.id] || 0); });
    return {
      f: initialFields(editing, initialCategory), sel, rows, stock, hasVar: vs.length > 0,
      images: [...(editing ? (editing.images?.length ? editing.images : editing.image ? [editing.image] : []) : [])],
      tags: [...(editing?.tags ?? [])],
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- computed once per mounted form (the parent keys it by product id)
  }, []);

  const [f, setF] = useState<Fields>(initial.f);
  const [stock, setStock] = useState(initial.stock);
  const [images, setImages] = useState<string[]>(initial.images);
  const [tags, setTags] = useState<string[]>(initial.tags);
  const [tagInput, setTagInput] = useState("");
  const [hasVar, setHasVar] = useState(initial.hasVar);
  const [sel, setSel] = useState<Sel>(initial.sel);
  const [rows, setRows] = useState<VarRow[]>(initial.rows);
  const [allPrice, setAllPrice] = useState("");
  const [allStock, setAllStock] = useState("");
  const [slugTouched, setSlugTouched] = useState(!!editing);
  const [descText, setDescText] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [errTick, setErrTick] = useState(0);
  const [over, setOver] = useState(false);
  const [active, setActive] = useState("");

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => { dirty.current = true; setF((p) => ({ ...p, [k]: v })); };
  const clearErr = (k: string) => setErrors((e) => (e[k] ? Object.fromEntries(Object.entries(e).filter(([x]) => x !== k)) : e));
  const onText = (k: keyof Fields, errKey?: string) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    set(k, e.target.value as never);
    if (errKey) clearErr(errKey);
  };

  // load description, page title, missing-product notice
  useEffect(() => {
    const el = descRef.current;
    if (el) {
      el.innerHTML = sanitizeHtml(editing?.desc || "");
      setDescText(el.innerText.trim());
    }
    dirty.current = false;
    if (editing) {
      const t = setTimeout(() => { document.title = `Edit ${editing.name} | Dreams POS`; }, 0);
      return () => clearTimeout(t);
    }
    if (idGiven && !warned.current) { warned.current = true; notify.warn("That product no longer exists. Starting a new one."); }
  }, [editing, idGiven]);

  // unsaved-changes guard
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  // section jump bar: highlight the section in view
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: "-35% 0px -55% 0px" });
    Object.values(sectionRefs.current).forEach((s) => s && io.observe(s));
    return () => io.disconnect();
  }, []);

  // focus the first invalid field after a failed save
  useEffect(() => {
    if (!errTick) return;
    const bad = formRef.current?.querySelector<HTMLElement>(".is-invalid");
    if (bad) {
      bad.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      bad.focus({ preventScroll: true });
    }
  }, [errTick]);

  const onDesc = () => { dirty.current = true; setDescText(descRef.current?.innerText.trim() ?? ""); };

  /* ---------------- derived ---------------- */
  const catOptions = db.categories.filter((c) => c.status === "active" || c.id === f.catId);
  const subs = subsOf(f.catId).filter((s) => s.status === "active" || s.id === f.subId);
  const subVal = subs.some((s) => s.id === f.subId) ? f.subId : subs[0]?.id ?? "";
  const brandOptions = db.brands.filter((b) => b.status === "active" || b.id === f.brandId);
  const enabledRows = rows.filter((r) => r.enabled);
  const totalStock = hasVar ? enabledRows.reduce((s, r) => s + intStock(r.stock), 0) : OUTLETS.reduce((s, o) => s + intStock(stock[o.id] ?? 0), 0);
  const price = numOrNull(f.price) || 0, cost = numOrNull(f.cost), compare = numOrNull(f.compare);
  const rate = taxRate(f.tax);
  const off = compare && compare > price ? Math.round((1 - price / compare) * 100) : 0;
  const c = cat(f.catId), s = sub(subVal), b = brand(f.brandId);
  const coverSrc = img(images[0]);
  const handle = f.slug.trim() || slug(f.name.trim()) || "your-product";
  const seoTitle = f.seoTitle.trim(), seoDesc = f.seoDesc.trim();

  const checks: Array<[string, boolean, string]> = [
    ["Add a product name", f.name.trim().length >= 3, "#h-basic"],
    ["Write a description (40+ characters)", descText.length >= 40, "#f-desc"],
    ["Upload at least one photo", images.length > 0, "#h-media"],
    ["Set a selling price", price > 0, "#h-pricing"],
    ["Choose a category", !!f.catId, "#h-org"],
    ["Pick a brand", !!f.brandId, "#h-org"],
    ["Add stock or variants", totalStock > 0, "#h-inv"],
    ["Add a compare-at price", (compare || 0) > price, "#h-pricing"],
    ["Write a meta description (50+ chars)", seoDesc.length >= 50, "#h-seo"],
    ["Add 2 or more tags", tags.length >= 2, "#h-org"],
  ];
  const score = checks.filter((x) => x[1]).length * 10;

  /* ---------------- tags ---------------- */
  const addTag = (raw: string) => {
    const t = raw.trim().toLowerCase().replace(/[^a-z0-9-_ ]/g, "").replace(/\s+/g, "-");
    if (!t) return;
    if (tags.includes(t)) { notify.info(`“${t}” is already added`); return; }
    if (tags.length >= 10) { notify.warn("You can add up to 10 tags"); return; }
    dirty.current = true;
    setTags([...tags, t]);
  };

  /* ---------------- media ---------------- */
  const addFiles = async (files: File[]) => {
    const next = [...images];
    for (const file of files) {
      if (next.length >= MAX_IMAGES) { notify.warn(`You can add up to ${MAX_IMAGES} photos`); break; }
      try { next.push(await imageToDataUrl(file)); } catch { notify.warn(`“${file.name}” could not be read as an image`); }
    }
    dirty.current = true;
    setImages(next);
  };
  const removeImage = async (i: number) => {
    if (!(await confirmBox({ title: "Remove this photo?", message: "It is removed from the product. You can upload it again before saving.", confirm: "Remove photo" }))) return;
    dirty.current = true;
    setImages((cur) => cur.filter((_, x) => x !== i));
  };

  /* ---------------- variants ---------------- */
  const rebuildRows = (nextSel: Sel) => {
    const spec = attrList().filter((a) => nextSel[a.id]?.size).map((a) => [optKey(a.id), a.values.map((v) => v.label).filter((l) => nextSel[a.id].has(l))] as [string, string[]]);
    const old = new Map(rows.map((r) => [r.key, r]));
    setRows(spec.length ? combos(spec).map((options) => {
      const key = comboKey(options);
      return old.get(key) || { key, options, sku: "", price: "", stock: "", enabled: true, id: null };
    }) : []);
  };
  const commitSel = (nextSel: Sel) => { dirty.current = true; setSel(nextSel); rebuildRows(nextSel); };
  const toggleAttr = (aid: string, on: boolean) => {
    const next: Sel = { ...sel };
    if (on) { const a = db.attributes.find((x) => x.id === aid); if (a) next[aid] = new Set(a.values.slice(0, Math.min(2, a.values.length)).map((v) => v.label)); }
    else delete next[aid];
    if (comboCount(next) > MAX_VARIANTS) { delete next[aid]; notify.warn(`That would create more than ${MAX_VARIANTS} variants.`); }
    commitSel(next);
  };
  const toggleVal = (aid: string, val: string) => {
    const cur = sel[aid], next = new Set(cur);
    if (next.has(val)) {
      if (next.size === 1) { notify.info("Keep at least one value, or untick the option."); return; }
      next.delete(val);
    } else {
      next.add(val);
      if (comboCount({ ...sel, [aid]: next }) > MAX_VARIANTS) { notify.warn(`That would create more than ${MAX_VARIANTS} variants.`); return; }
    }
    commitSel({ ...sel, [aid]: next });
  };
  const patchRow = (i: number, patch: Partial<VarRow>, errKey?: string) => {
    dirty.current = true;
    setRows((rs) => rs.map((r, x) => (x === i ? { ...r, ...patch } : r)));
    if (errKey) clearErr(errKey);
  };
  const applyAll = () => {
    if (allPrice === "" && allStock === "") { notify.info("Enter a price or stock to apply."); return; }
    dirty.current = true;
    setRows((rs) => rs.map((r) => ({ ...r, ...(allPrice !== "" ? { price: allPrice } : {}), ...(allStock !== "" ? { stock: allStock } : {}) })));
    notify.info(`Applied to ${plural(rows.length, "variant")}`);
  };

  /* ---------------- validate + save ---------------- */
  function validate(target: string): boolean {
    const e: Record<string, string> = {};
    let ok = true;
    if (f.name.trim().length < 2) e.name = "Enter a product name (at least 2 characters).";
    if (!f.catId) e.cat = "Choose a category.";
    if (f.price === "" || Number(f.price) < 0) e.price = "Enter a selling price of 0 or more.";
    else if (target === "active" && Number(f.price) <= 0) e.price = "Set a price above ₹0 before publishing.";
    if (f.compare !== "" && Number(f.compare) <= Number(f.price || 0)) e.compare = "Compare-at price must be higher than the selling price.";
    if (f.cost !== "" && Number(f.cost) < 0) e.cost = "Cost can’t be negative.";
    if (f.barcode.trim() && !/^\d{8,14}$/.test(f.barcode.trim())) e.barcode = "Barcodes are 8 to 14 digits.";
    const sku = f.sku.trim().toUpperCase();
    if (sku) {
      const clash = db.products.some((p) => (!editing || p.id !== editing.id) && p.sku === sku) || db.variants.some((v) => (!editing || v.productId !== editing.id) && v.sku === sku);
      if (clash) e.sku = "That SKU is already used by another product.";
    }
    if (hasVar) {
      if (!rows.length) { ok = false; notify.warn("Pick at least one variant option, or turn variants off."); sectionRefs.current["sec-variants"]?.scrollIntoView({ behavior: "smooth" }); }
      const skus = rows.map((r) => r.sku.trim().toUpperCase()).filter(Boolean);
      if (new Set(skus).size !== skus.length) { ok = false; notify.warn("Two variants share the same SKU."); }
      rows.forEach((r, i) => { if (r.price !== "" && Number(r.price) < 0) { ok = false; e[`row-${i}`] = "Invalid"; } });
    }
    setErrors(e);
    if (Object.keys(e).length) ok = false;
    if (!ok) setErrTick((t) => t + 1);
    return ok;
  }

  function submit(target: string) {
    if (!validate(target)) { notify.warn("Please fix the highlighted fields."); return; }
    const p = persistProduct({ editing, f, subVal, tags, images, stock, hasVar, rows, html: descRef.current?.innerHTML ?? "" }, target);
    if (!save()) { notify.error("Browser storage is full. Remove some photos and try again."); return; }
    dirty.current = false;
    const verb = !editing ? (p.status === "active" ? "published" : "saved as draft") : "updated";
    flash(`“${p.name}” ${verb}`);
    navigate(all_routes.products);
  }

  async function onDelete() {
    if (!editing) return;
    if (!(await confirmBox({ title: `Delete “${editing.name}”?`, message: "This also removes its variants and reviews. You can’t undo this.", confirm: "Delete product" }))) return;
    deleteProduct(editing.id);
    save();
    dirty.current = false;
    flash(`“${editing.name}” deleted`, "error");
    navigate(all_routes.products);
  }

  const onGenSku = () => {
    if (!f.catId) { setErrors((e) => ({ ...e, cat: "Choose a category first." })); catRef.current?.focus(); return; }
    set("sku", generateSku(f.catId, subVal, editing?.id));
  };

  const onStatus = (v: string) => {
    dirty.current = true;
    setF((p) => ({ ...p, status: v, chOnline: v === "active" ? true : p.chOnline }));
  };

  const saveKind = (kind: "draft" | "active") => (editing ? "keep" : kind);
  const publishLabel = editing ? "Save changes" : "Publish product";
  const publishIcon = editing ? "ti-device-floppy" : "ti-rocket";
  const bad = (k: string) => ({ "aria-invalid": !!errors[k] });
  const inv = (k: string, base: string) => `${base}${errors[k] ? " is-invalid" : ""}`;
  const attrs = attrList();

  return (
    <>
      {/* ================= HERO ================= */}
      <ModuleHero
        group="catalog" groupTo="products" current="addProduct" icon={editing ? "ti-pencil" : "ti-square-plus"}
        title={editing ? "Edit Product" : "Add Product"}
        description={editing
          ? `Editing ${editing.name} (${editing.sku}). Last updated ${new Date(editing.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}.`
          : "Fill in the details below. Required fields are marked with a star, and the listing-quality checklist shows how complete your product is."}
        actions={<>
          <Link to={all_routes.products} className="btn-soft">Cancel</Link>
          {!editing && <button type="button" className="btn-soft" onClick={() => submit("draft")}><i className="ti ti-device-floppy" />Save as draft</button>}
          <button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={() => submit(saveKind("active"))}><i className={`ti ${publishIcon}`} /><span>{publishLabel}</span></button>
        </>}
      />

      {/* Section jump bar */}
      <nav id="secnav" className="sticky top-[5.25rem] z-20 rounded-2xl border border-line bg-surface/85 p-1.5 shadow-lg shadow-black/5 backdrop-blur-xl" aria-label="Form sections">
        <div className="cnav" id="secnav-list">
          {SECTIONS.map(([sid, label, icon]) => (
            <a key={sid} href={`#${sid}`} aria-current={active === sid ? "true" : undefined}><i className={`ti ${icon}`} />{label}</a>
          ))}
        </div>
      </nav>

      <form ref={formRef} id="product-form" className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]" noValidate autoComplete="off" onSubmit={(e) => e.preventDefault()}>
        {/* ============ LEFT: sections ============ */}
        <div className="min-w-0 space-y-5">
          {/* 1 Basic info */}
          <section id="sec-basic" ref={(el) => { sectionRefs.current["sec-basic"] = el; }} className="oc rise p-5 sm:p-6" aria-labelledby="h-basic">
            <SectionHead n={1} id="h-basic" title="Basic information" sub="Name, identifiers and the description shoppers will read." />
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormField label="Product name" htmlFor="f-name" required className="sm:col-span-2" error={errors.name}>
                <input id="f-name" name="name" type="text" className={inv("name", "fld")} maxLength={120} placeholder="e.g. Wireless Earbuds Pro" required value={f.name} {...bad("name")}
                  onChange={(e) => {
                    set("name", e.target.value);
                    clearErr("name");
                    if (!slugTouched) setF((p) => ({ ...p, name: e.target.value, slug: slug(e.target.value) }));
                  }} />
                <p className="fld-hint">A short, descriptive name. Include the key feature or model.</p>
              </FormField>
              <FormField label="SKU" htmlFor="f-sku" small="(auto-generated if empty)" error={errors.sku}>
                <div className="flex gap-2">
                  <input id="f-sku" name="sku" type="text" className={inv("sku", "fld uppercase")} maxLength={40} placeholder="AUD-EA-204" value={f.sku} {...bad("sku")} onChange={onText("sku", "sku")} />
                  <button type="button" className="btn-soft shrink-0" title="Generate a SKU from category and name" onClick={onGenSku}><i className="ti ti-wand" />Generate</button>
                </div>
              </FormField>
              <FormField label="Barcode" htmlFor="f-barcode" small="(EAN / UPC)" error={errors.barcode}>
                <div className="fld-group"><i className="ti ti-barcode fld-ico" />
                  <input id="f-barcode" name="barcode" type="text" inputMode="numeric" className={inv("barcode", "fld has-ico tabular-nums")} maxLength={14} placeholder="8901234567890" value={f.barcode} {...bad("barcode")}
                    onChange={(e) => { set("barcode", e.target.value.replace(/\D/g, "")); clearErr("barcode"); }} />
                </div>
              </FormField>
              <div className="sm:col-span-2" data-field>
                <label className="fld-label" htmlFor="f-desc">Description</label>
                <RichEditor areaRef={descRef} charCount={descText.length} onChange={onDesc} />
              </div>
            </div>
          </section>

          {/* 2 Media */}
          <section id="sec-media" ref={(el) => { sectionRefs.current["sec-media"] = el; }} className="oc rise rise-1 p-5 sm:p-6" aria-labelledby="h-media">
            <SectionHead n={2} id="h-media" title="Media" sub="Up to 6 photos. The first one is the cover shown in listings.">
              <span id="media-count" className="chip chip-muted ml-auto">{images.length} / {MAX_IMAGES}</span>
            </SectionHead>
            <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <label
                className={`drop${over ? " is-over" : ""}`} id="dropzone" htmlFor="f-files"
                onDragEnter={(e) => { e.preventDefault(); setOver(true); }}
                onDragOver={(e) => { e.preventDefault(); setOver(true); }}
                onDragLeave={(e) => { e.preventDefault(); setOver(false); }}
                onDrop={(e) => { e.preventDefault(); setOver(false); void addFiles(Array.from(e.dataTransfer.files)); }}
              >
                <i className="ti ti-cloud-upload" />
                <span className="text-sm font-bold text-ink">Drop photos here or <span className="text-primary underline">browse</span></span>
                <span className="text-xs">JPG, PNG or WebP. They are resized to keep the demo store light.</span>
                <input id="f-files" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void addFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
              </label>
              <div>
                <ul id="media-grid" className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4" aria-label="Product photos">
                  {images.map((src, i) => (
                    <li key={`${i}-${src.slice(-24)}`} className={`media-tile ${i === 0 ? "is-cover" : ""}`}>
                      <img src={img(src)} alt={`Product photo ${i + 1}`} />
                      {i === 0 && <span className="chip chip-solid-gold media-flag">Cover</span>}
                      <div className="media-bar">
                        {i ? <button type="button" onClick={() => { dirty.current = true; setImages((cur) => [cur[i], ...cur.filter((_, x) => x !== i)]); }}>Make cover</button> : <span />}
                        <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => void removeImage(i)}><i className="ti ti-trash" /></button>
                      </div>
                    </li>
                  ))}
                </ul>
                {images.length === 0 && <p id="media-empty" className="rounded-2xl border border-dashed border-line p-5 text-center text-xs text-muted">No photos yet. Upload your own, or try the sample photos below.</p>}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
              <span className="text-xs font-semibold text-muted">Sample photos</span>
              <div id="samples" className="flex flex-wrap gap-2">
                {SAMPLE_IMAGES.map((k) => (
                  <button key={k} type="button" className="pth disabled:opacity-40" style={{ "--s": "2.6rem" } as React.CSSProperties} disabled={images.includes(k)}
                    aria-label={`Add sample photo ${k.replace(".jpg", "").replace(/-/g, " ")}`}
                    onClick={() => { if (images.length >= MAX_IMAGES) { notify.warn(`You can add up to ${MAX_IMAGES} photos`); return; } dirty.current = true; setImages((cur) => [...cur, k]); }}>
                    <img src={img(k)} alt="" />
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 3 Pricing */}
          <section id="sec-pricing" ref={(el) => { sectionRefs.current["sec-pricing"] = el; }} className="oc rise rise-1 p-5 sm:p-6" aria-labelledby="h-pricing">
            <SectionHead n={3} id="h-pricing" title="Pricing" sub="Set the selling price and see your margin instantly." />
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <FormField label="Selling price" htmlFor="f-price" required error={errors.price}>
                <div className="fld-group"><span className="fld-pre">₹</span><input id="f-price" name="price" type="number" min="0" step="0.01" inputMode="decimal" className={inv("price", "fld has-pre tabular-nums")} placeholder="0" value={f.price} {...bad("price")} onChange={onText("price", "price")} /></div>
              </FormField>
              <FormField label="Compare-at price" htmlFor="f-compare" small="(MRP)" error={errors.compare}>
                <div className="fld-group"><span className="fld-pre">₹</span><input id="f-compare" name="compare" type="number" min="0" step="0.01" inputMode="decimal" className={inv("compare", "fld has-pre tabular-nums")} placeholder="0" value={f.compare} {...bad("compare")} onChange={onText("compare", "compare")} /></div>
              </FormField>
              <FormField label="Cost per item" htmlFor="f-cost" error={errors.cost}>
                <div className="fld-group"><span className="fld-pre">₹</span><input id="f-cost" name="cost" type="number" min="0" step="0.01" inputMode="decimal" className={inv("cost", "fld has-pre tabular-nums")} placeholder="0" value={f.cost} {...bad("cost")} onChange={onText("cost", "cost")} /></div>
              </FormField>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-4" aria-live="polite">
              <div className="row-tint tone-sage py-2.5"><dt className="text-[10px] text-muted">Profit / unit</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{price && cost != null ? money(price - cost) : "—"}</dd></div>
              <div className="row-tint tone-gold py-2.5"><dt className="text-[10px] text-muted">Margin</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{price && cost != null ? ((price - cost) / price * 100).toFixed(1) + "%" : "—"}</dd></div>
              <div className="row-tint tone-sky py-2.5"><dt className="text-[10px] text-muted">Customer saves</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{compare && compare > price ? `${money(compare - price)} (${Math.round((1 - price / compare) * 100)}%)` : "—"}</dd></div>
              <div className="row-tint tone-plum py-2.5"><dt className="text-[10px] text-muted">Price incl. tax</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{price ? money(f.incl ? price : price * (1 + rate / 100)) : "—"}</dd></div>
            </dl>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField label="Tax class" htmlFor="f-tax">
                <FldSelect id="f-tax" name="taxClass" className="fld" value={f.tax} onChange={onText("tax")}>
                  <option value="gst-0">GST 0% (exempt)</option><option value="gst-5">GST 5%</option><option value="gst-12">GST 12%</option><option value="gst-18">GST 18%</option><option value="gst-28">GST 28%</option>
                </FldSelect>
              </FormField>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3">
                <div><p className="text-xs font-bold text-ink">Price already includes tax</p><p className="text-[11px] text-muted">Turn on if the price above is the final amount.</p></div>
                <Switch small={false} checked={f.incl} onChange={(v) => set("incl", v)} label="Price includes tax" />
              </div>
            </div>
          </section>

          {/* 4 Inventory */}
          <section id="sec-inventory" ref={(el) => { sectionRefs.current["sec-inventory"] = el; }} className="oc rise rise-1 p-5 sm:p-6" aria-labelledby="h-inv">
            <SectionHead n={4} id="h-inv" title="Inventory" sub="Starting stock at each outlet and when to reorder.">
              <span className="chip chip-sky ml-auto" id="inv-total">{plural(totalStock, "unit")}</span>
            </SectionHead>
            <p id="inv-variant-note" className={`mt-4 ${hasVar ? "" : "hidden "}rounded-xl bg-info/10 p-3 text-xs text-info`}><i className="ti ti-info-circle mr-1" />This product has variants, so stock is set per variant in the Variants section below.</p>
            <div id="inv-outlets" className={`mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4${hasVar ? " opacity-50" : ""}`}>
              {OUTLETS.map((o) => (
                <div key={o.id} data-field>
                  <label className="fld-label" htmlFor={`st-${o.id}`}>{o.name}</label>
                  <div className="fld-group"><i className={`ti ${o.icon} fld-ico`} />
                    <input id={`st-${o.id}`} type="number" min="0" step="1" className="fld has-ico tabular-nums" value={stock[o.id] ?? "0"} disabled={hasVar}
                      onChange={(e) => { dirty.current = true; setStock((st) => ({ ...st, [o.id]: e.target.value })); }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField label="Reorder point" htmlFor="f-reorder">
                <input id="f-reorder" name="reorder" type="number" min="0" step="1" className="fld tabular-nums" value={f.reorder} onChange={onText("reorder")} />
                <p className="fld-hint">You'll see a low-stock alert when the total drops to this number.</p>
              </FormField>
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3">
                <div><p className="text-xs font-bold text-ink">Allow back-orders</p><p className="text-[11px] text-muted">Keep selling when stock reaches zero.</p></div>
                <Switch small={false} checked={f.backorder} onChange={(v) => set("backorder", v)} label="Allow back-orders" />
              </div>
            </div>
          </section>

          {/* 5 Variants */}
          <section id="sec-variants" ref={(el) => { sectionRefs.current["sec-variants"] = el; }} className="oc rise rise-1 p-5 sm:p-6" aria-labelledby="h-var">
            <SectionHead n={5} id="h-var" title="Variants" sub="Does this product come in sizes, colors or other options?">
              <span className="ml-auto"><Switch small={false} checked={hasVar} onChange={(v) => { dirty.current = true; setHasVar(v); }} label="This product has variants" /></span>
            </SectionHead>
            <div id="var-panel" className={`mt-5 space-y-4${hasVar ? "" : " hidden"}`}>
              <div>
                <p className="fld-label">1. Choose options and values</p>
                <div id="var-attrs" className="grid gap-3 md:grid-cols-2">
                  {attrs.map((a) => {
                    const used = sel[a.id];
                    return (
                      <div key={a.id} className={`rounded-2xl border p-3 transition ${used ? "border-primary/50 bg-primary/5" : "border-line"}`}>
                        <label className="flex cursor-pointer items-center gap-3">
                          <input type="checkbox" className="cb" checked={!!used} aria-label={`Use ${a.name}`} onChange={(e) => toggleAttr(a.id, e.target.checked)} />
                          <span className="oc-ico tone-gold !size-8 !text-sm"><i className={`ti ${a.icon}`} /></span>
                          <b className="text-xs text-ink">{a.name}</b>
                          <span className="ml-auto text-[11px] text-muted">{a.values.length} values</span>
                        </label>
                        {used && (
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {a.values.map((v) => (
                              <button key={v.label} type="button" className="vchip" aria-pressed={used.has(v.label)} onClick={() => toggleVal(a.id, v.label)}>
                                {a.type === "swatch" && v.hex ? <span className="swatch" style={{ "--c": v.hex } as React.CSSProperties} /> : null}{v.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="fld-hint">Manage option lists on <Link to={all_routes.productAttributes} className="font-semibold text-primary hover:underline">Product Attributes</Link>.</p>
              </div>
              <div>
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <p className="fld-label !mb-0">2. Set price and stock <span id="var-count" className="chip chip-muted ml-1">{plural(rows.length, "variant")}</span></p>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="fld-group"><span className="fld-pre">₹</span><input id="v-all-price" type="number" min="0" className="fld fld-sm has-pre w-28 tabular-nums" placeholder="Price" aria-label="Price for all variants" value={allPrice} onChange={(e) => setAllPrice(e.target.value)} /></div>
                    <input id="v-all-stock" type="number" min="0" className="fld fld-sm w-24 tabular-nums" placeholder="Stock" aria-label="Stock for all variants" value={allStock} onChange={(e) => setAllStock(e.target.value)} />
                    <button type="button" className="btn-soft" onClick={applyAll}><i className="ti ti-checks" />Apply to all</button>
                  </div>
                </div>
                <div id="var-table" className="mt-3 overflow-x-auto rounded-2xl border border-line">
                  {!rows.length ? (
                    <p className="p-5 text-center text-xs text-muted">Pick at least one option and value above to generate variants.</p>
                  ) : (
                    <table className="tbl min-w-[40rem]">
                      <thead><tr><th scope="col">Variant</th><th scope="col">SKU</th><th scope="col" className="num">Price (₹)</th><th scope="col" className="num">Stock</th><th scope="col" className="text-center">On</th></tr></thead>
                      <tbody>
                        {rows.map((r, i) => {
                          const label = Object.values(r.options).join(" ");
                          return (
                            <tr key={r.key} className={r.enabled ? "" : "opacity-55"}>
                              <td><div className="flex flex-wrap gap-1">{Object.values(r.options).map((v) => <span key={v} className="opt-chip">{v}</span>)}</div></td>
                              <td><input type="text" className="cell-in is-text uppercase" placeholder="Auto" aria-label={`SKU for ${label}`} value={r.sku} onChange={(e) => patchRow(i, { sku: e.target.value })} /></td>
                              <td className="num">
                                <input type="number" min="0" className={errors[`row-${i}`] ? "cell-in is-invalid" : "cell-in"} placeholder={String(price || "0")} aria-label={`Price for ${label}`} value={r.price} onChange={(e) => patchRow(i, { price: e.target.value }, `row-${i}`)} />
                                {errors[`row-${i}`] && <p className="fld-error" role="alert">{errors[`row-${i}`]}</p>}
                              </td>
                              <td className="num"><input type="number" min="0" step="1" className="cell-in" placeholder="0" aria-label={`Stock for ${label}`} value={r.stock} onChange={(e) => patchRow(i, { stock: e.target.value })} /></td>
                              <td className="text-center"><Switch checked={r.enabled} onChange={(v) => patchRow(i, { enabled: v })} label="Enable variant" /></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 6 Shipping */}
          <section id="sec-shipping" ref={(el) => { sectionRefs.current["sec-shipping"] = el; }} className="oc rise rise-1 p-5 sm:p-6" aria-labelledby="h-ship">
            <SectionHead n={6} id="h-ship" title="Shipping" sub="Used to calculate delivery charges and pick the right carrier." />
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <FormField label="Weight" htmlFor="f-weight" className="lg:col-span-1">
                <div className="fld-group"><input id="f-weight" name="weight" type="number" min="0" step="0.01" className="fld has-suf tabular-nums" placeholder="0.00" value={f.weight} onChange={onText("weight")} /><span className="fld-suf">kg</span></div>
              </FormField>
              <FormField label="Length" htmlFor="f-l"><div className="fld-group"><input id="f-l" type="number" min="0" className="fld has-suf tabular-nums" placeholder="0" value={f.l} onChange={onText("l")} /><span className="fld-suf">cm</span></div></FormField>
              <FormField label="Width" htmlFor="f-w"><div className="fld-group"><input id="f-w" type="number" min="0" className="fld has-suf tabular-nums" placeholder="0" value={f.w} onChange={onText("w")} /><span className="fld-suf">cm</span></div></FormField>
              <FormField label="Height" htmlFor="f-h"><div className="fld-group"><input id="f-h" type="number" min="0" className="fld has-suf tabular-nums" placeholder="0" value={f.h} onChange={onText("h")} /><span className="fld-suf">cm</span></div></FormField>
              <FormField label="Shipping class" htmlFor="f-ship">
                <FldSelect id="f-ship" className="fld" value={f.ship} onChange={onText("ship")}><option value="standard">Standard</option><option value="fragile">Fragile</option><option value="oversized">Oversized</option><option value="free">Free shipping</option></FldSelect>
              </FormField>
            </div>
          </section>

          {/* 7 SEO */}
          <section id="sec-seo" ref={(el) => { sectionRefs.current["sec-seo"] = el; }} className="oc rise rise-1 p-5 sm:p-6" aria-labelledby="h-seo">
            <SectionHead n={7} id="h-seo" title="Search engine listing" sub="Preview how this product may appear on Google." />
            <div className="snippet mt-5" aria-live="polite">
              <p className="s-url">{`dreams.shop › products › ${handle}`}</p>
              <p className="s-title">{(seoTitle || f.name.trim() || "Your product title").slice(0, 70)}</p>
              <p className="s-desc">{seoDesc || descText.slice(0, 155) || "Add a meta description to control how this product appears in search results."}</p>
            </div>
            <div className="mt-4 grid gap-4">
              <div data-field>
                <div className="flex items-center justify-between"><label className="fld-label" htmlFor="f-seo-title">Page title</label><span className="text-[11px] tabular-nums text-muted" style={{ color: seoTitle.length > 60 ? "#d0643f" : undefined }}>{seoTitle.length} / 60</span></div>
                <input id="f-seo-title" type="text" className="fld" maxLength={70} placeholder="Defaults to the product name" value={f.seoTitle} onChange={onText("seoTitle")} />
              </div>
              <div data-field>
                <div className="flex items-center justify-between"><label className="fld-label" htmlFor="f-seo-desc">Meta description</label><span className="text-[11px] tabular-nums text-muted" style={{ color: seoDesc.length > 160 ? "#d0643f" : undefined }}>{seoDesc.length} / 160</span></div>
                <textarea id="f-seo-desc" className="fld" rows={3} maxLength={180} placeholder="A one or two sentence summary with the main keywords." value={f.seoDesc} onChange={onText("seoDesc")} />
              </div>
              <div data-field>
                <label className="fld-label" htmlFor="f-slug">URL handle</label>
                <div className="fld-group"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted">dreams.shop/products/</span>
                  <input id="f-slug" name="slug" type="text" className="fld !pl-[10.4rem]" maxLength={90} placeholder="your-product" value={f.slug}
                    onChange={(e) => { set("slug", e.target.value); setSlugTouched(!!e.target.value); }} />
                </div>
              </div>
            </div>
          </section>

          <div className="savebar" id="savebar">
            <p className="flex items-center gap-2 text-xs text-muted"><span className="live-dot" aria-hidden="true" /><span>Changes are saved to this browser when you press save.</span></p>
            <div className="flex flex-wrap items-center gap-2">
              {editing && <button type="button" className="btn-soft !text-[#c4402a]" onClick={() => void onDelete()}><i className="ti ti-trash" />Delete</button>}
              {!editing && <button type="button" className="btn-soft" onClick={() => submit("draft")}><i className="ti ti-device-floppy" />Save as draft</button>}
              <button type="button" className="btn-primary btn-lg !rounded-xl font-bold" onClick={() => submit(saveKind("active"))}><i className={`ti ${publishIcon}`} /><span>{publishLabel}</span></button>
            </div>
          </div>
        </div>

        {/* ============ RIGHT: organisation + preview ============ */}
        <aside className="min-w-0 space-y-5 xl:sticky xl:top-[9rem] xl:self-start" aria-label="Product settings">
          <section className="oc rise p-5" aria-labelledby="h-status">
            <h2 id="h-status" className="oc-title">Status &amp; channels</h2>
            <fieldset className="mt-3 grid gap-2">
              <legend className="sr-only">Product status</legend>
              {([["active", "Active", "Visible and ready to sell", "tone-sage", "ti-circle-check"], ["draft", "Draft", "Hidden while you finish it", "tone-gold", "ti-pencil"], ["archived", "Archived", "Retired, kept for records", "tone-clay", "ti-archive"]] as const).map(([v, t, d, tone, ico]) => (
                <label key={v} className="opt">
                  <input type="radio" name="status" value={v} checked={f.status === v} onChange={() => onStatus(v)} />
                  <span className={`oc-ico ${tone} !size-8 !text-sm`}><i className={`ti ${ico}`} /></span>
                  <span><b className="block text-xs text-ink">{t}</b><span className="text-[11px] text-muted">{d}</span></span>
                </label>
              ))}
            </fieldset>
            <ul className="mt-4 space-y-3 border-t border-line pt-4 text-xs">
              <li className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-ink"><i className="ti ti-cash-register text-muted" />POS terminal</span><Switch checked={f.chPos} onChange={(v) => set("chPos", v)} label="Sell on POS terminal" /></li>
              <li className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-ink"><i className="ti ti-world text-muted" />Online store</span><Switch checked={f.chOnline} onChange={(v) => set("chOnline", v)} label="Sell on online store" /></li>
              <li className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-ink"><i className="ti ti-building-community text-muted" />Marketplaces</span><Switch checked={f.chMarket} onChange={(v) => set("chMarket", v)} label="Sell on marketplaces" /></li>
            </ul>
          </section>

          <section className="oc rise rise-1 p-5" aria-labelledby="h-org">
            <h2 id="h-org" className="oc-title">Organization</h2>
            <div className="mt-3 space-y-4">
              <div data-field>
                <div className="flex items-center justify-between"><label className="fld-label" htmlFor="f-cat">Category <span className="text-danger">*</span></label><Link to={all_routes.categories} className="mb-1.5 text-[11px] font-semibold text-primary hover:underline">Manage</Link></div>
                <FldSelect ref={catRef} id="f-cat" name="catId" className={inv("cat", "fld")} value={f.catId} {...bad("cat")}
                  onChange={(e) => { dirty.current = true; setF((p) => ({ ...p, catId: e.target.value, subId: "" })); clearErr("cat"); }}>
                  <option value="">Select a category</option>
                  {catOptions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </FldSelect>
                {errors.cat && <p className="fld-error" role="alert">{errors.cat}</p>}
              </div>
              <div data-field>
                <label className="fld-label" htmlFor="f-sub">Sub category</label>
                <FldSelect id="f-sub" name="subId" className="fld" value={subVal} disabled={!subs.length} onChange={onText("subId")}>
                  {subs.length ? subs.map((x) => <option key={x.id} value={x.id}>{x.name}</option>) : <option value="">{f.catId ? "No sub categories yet" : "Choose a category first"}</option>}
                </FldSelect>
              </div>
              <div data-field>
                <div className="flex items-center justify-between"><label className="fld-label" htmlFor="f-brand">Brand</label><Link to={all_routes.brands} className="mb-1.5 text-[11px] font-semibold text-primary hover:underline">Manage</Link></div>
                <FldSelect id="f-brand" name="brandId" className="fld" value={f.brandId} onChange={onText("brandId")}>
                  <option value="">No brand</option>
                  {brandOptions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </FldSelect>
              </div>
              <div data-field>
                <label className="fld-label" htmlFor="f-tag">Tags <small>(press Enter)</small></label>
                <div className="tag-input" id="tag-box">
                  {tags.map((t, i) => (
                    <span key={t} className="tag">#{t}<button type="button" aria-label={`Remove tag ${t}`} onClick={() => { dirty.current = true; setTags(tags.filter((_, x) => x !== i)); }}><i className="ti ti-x" /></button></span>
                  ))}
                  <input id="f-tag" type="text" maxLength={24} placeholder="Add a tag…" aria-describedby="tag-hint" value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagInput); setTagInput(""); }
                      else if (e.key === "Backspace" && !tagInput && tags.length) { dirty.current = true; setTags(tags.slice(0, -1)); }
                    }}
                    onBlur={() => { if (tagInput.trim()) { addTag(tagInput); setTagInput(""); } }} />
                </div>
                <p id="tag-hint" className="fld-hint">Helps search and filters. Up to 10 tags.</p>
              </div>
            </div>
          </section>

          <section className="oc rise rise-2 p-5" aria-labelledby="h-prev">
            <div className="oc-head"><h2 id="h-prev" className="oc-title">Live preview</h2><span className="chip chip-muted">Storefront card</span></div>
            <article className={`pcard mt-3 tone-${c ? c.tone : "gold"}`} id="preview" aria-live="polite">
              <div className="pcard-media">
                {coverSrc ? <img src={coverSrc} alt="" /> : <i className={`ti ${(s && s.icon) || (c && c.icon) || "ti-package"}`} />}
                <span className="absolute right-2.5 top-2.5 rounded-full bg-surface/90 p-0.5 backdrop-blur"><Chip status={f.status || "draft"} /></span>
                {off ? <span className="chip chip-solid-gold absolute bottom-2.5 left-2.5">-{off}%</span> : null}
              </div>
              <div className="space-y-1.5 p-4">
                <p className="truncate text-[10.5px] font-bold uppercase tracking-wider text-muted">{c ? c.name : "Category"}{b ? ` · ${b.name}` : ""}</p>
                <p className="line-clamp-2 text-sm font-bold leading-snug text-ink">{f.name.trim() || "Your product name"}</p>
                <p><b className="text-base text-ink">{price ? money(price) : "₹0"}</b>{off ? <> <s className="text-[11px] text-muted">{money(compare)}</s></> : null}</p>
                {hasVar && rows.length ? <p className="text-[11px] text-muted">{plural(rows.length, "variant")} available</p> : null}
              </div>
            </article>
          </section>

          <section className="oc rise rise-2 p-5" aria-labelledby="h-score">
            <div className="flex items-center gap-4">
              <div className="relative size-16 shrink-0">
                <svg viewBox="0 0 48 48" className="size-full -rotate-90" aria-hidden="true">
                  <circle cx="24" cy="24" r="19" fill="none" stroke="currentColor" className="text-line" strokeWidth="5" />
                  <circle cx="24" cy="24" r="19" fill="none" stroke={score < 50 ? "#d0643f" : score < 80 ? "#e0a030" : "#4f9a6a"} strokeWidth="5" strokeLinecap="round" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - score / 100)} className="[transition:stroke-dashoffset_.6s_cubic-bezier(.2,.8,.2,1)]" />
                </svg>
                <span className="absolute inset-0 grid place-items-center text-sm font-extrabold tabular-nums text-ink">{score}</span>
              </div>
              <div>
                <h2 id="h-score" className="oc-title">Listing quality</h2>
                <p className="text-[11px] text-muted">{score >= 80 ? "Great listing. Ready to publish." : score >= 50 ? "Good start. A few details left." : "Complete the checklist to boost conversions."}</p>
              </div>
            </div>
            <ul id="checklist" className="mt-4 space-y-1.5 text-xs">
              {checks.map(([label, ok, target]) => (
                <li key={label}>
                  <a href={target} className={`flex items-center gap-2 rounded-lg px-1.5 py-1 transition hover:bg-surface-2 ${ok ? "text-muted line-through decoration-muted/40" : "text-ink"}`}>
                    <i className={`ti ${ok ? "ti-circle-check text-emerald-600" : "ti-circle-dashed text-muted"} text-base`} />{label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </form>
    </>
  );
}
