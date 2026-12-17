import { useEffect, useReducer, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { allProducts, db, deleteProduct, product as getProduct, save, touch } from "@/core/data/catalog";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { money, moneyShort, num, plural } from "@/utils/format";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import ModuleHero from "@/components/module/ModuleHero";
import { toast } from "./products/toast";
import Hero from "./productDetails/Hero";
import { bucketize, insightsOf, type Insights, type Range } from "./productDetails/insights";
import { loadShop } from "./productDetails/shop";
import { ActivityTab, DetailsTab, OverviewTab, SalesTab, StockTab, ReviewsTab } from "./productDetails/tabs";
import FldSelect from "@/components/prime/FldSelect";

type Tab = "overview" | "variants" | "sales" | "reviews" | "activity" | "details";

const byName = (rev: number) => { void rev; return db.products.slice().sort((a, z) => a.name.localeCompare(z.name)); };

/** `rev` is the local change counter: the catalog db is mutated in place, so it is what tells React to recompute. */
function readProduct(wanted: string | null, rev: number) {
  void rev;
  return db.products.find((q) => q.id === wanted) ?? allProducts().sort((a, z) => z.sold - a.sold)[0];
}

function buildKpis(p: (typeof db.products)[number], x: Insights): Kpi[] {
  const wk = bucketize(x.lines, "w12").spans.map((b) => b.units);
  const weekly = wk.some(Boolean) ? wk.slice(-8) : [0.7, 0.9, 0.8, 1.1, 1, 1.2, 1.1, 1.3].map((f) => Math.round((p.sold / 4) * f));
  const stBad = ({ out: "chip-down", low: "chip-gold", ok: "chip-up", over: "chip-sky" } as Record<string, string>)[x.state] || "chip-up";
  return [
    { label: "Sold per month", value: p.sold, icon: "ti-flame", tone: "gold", trend: weekly, delta: x.rank ? (x.rank <= 10 ? `#${x.rank} best seller` : `Rank ${x.rank} of ${allProducts().length}`) : "", deltaTone: x.rank && x.rank <= 10 ? "chip-gold" : "chip-muted", note: x.units ? `${num(x.units)} units in recent orders` : "From the catalog" },
    { label: "Revenue per month", text: moneyShort(p.sold * p.price), icon: "ti-coins", tone: "sage", trend: weekly.map((v) => v * p.price), delta: `${x.margin}% margin`, deltaTone: x.margin >= 40 ? "chip-up" : "chip-gold", note: `At ${money(p.price)} each` },
    { label: "Stock on hand", value: x.total, suffix: " units", icon: "ti-building-warehouse", tone: "sky", trend: x.outlets.map((o) => o.qty), delta: ({ out: "Out of stock", low: "Low stock", ok: "In stock", over: "Overstock" } as Record<string, string>)[x.state], deltaTone: stBad, note: x.cover != null ? `${x.cover} days of cover` : `Reorder at ${p.reorder}` },
    { label: "Customer rating", value: x.score ? Number(x.score.toFixed(1)) : 0, decimals: 1, suffix: " ★", icon: "ti-star", tone: "plum", trend: x.dist.slice().reverse().map((n, i) => n * (i + 1)), delta: plural(x.count, "review"), deltaTone: "chip-sky", note: `${x.reviews.filter((r) => r.status === "pending").length} awaiting moderation` },
  ];
}

export default function ProductDetails() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [rev, bump] = useReducer((n: number) => n + 1, 0);
  const [shop] = useState(loadShop);
  const [tab, setTab] = useState<Tab>("overview");
  const [range, setRange] = useState("");
  const tabsRef = useRef<HTMLDivElement>(null);

  const wanted = params.get("id");
  const p = readProduct(wanted, rev);
  const id = p ? p.id : "";

  // the address bar always names the product on screen
  useEffect(() => {
    if (id && wanted !== id) setParams({ id }, { replace: true });
  }, [id, wanted, setParams]);
  useEffect(() => { if (p) document.title = `${p.name} | Product Details | Dreams POS`; }, [p]);

  const pick = (nextId: string) => { setParams({ id: nextId }, { replace: true }); setTab("overview"); setRange(""); };
  const go = (step: number) => {
    const list = byName(rev), at = list.findIndex((q) => q.id === id);
    pick(list[(at + step + list.length) % list.length].id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const x = p ? insightsOf(p, shop, rev) : null;
  const counts = x ? { variants: x.vs.length || "", sales: new Set(x.lines.map((l) => l.o.id)).size, reviews: x.reviews.length } : { variants: "", sales: 0, reviews: 0 };
  // a draft is not on sale yet: it has no orders or reviews, so those tabs stay hidden instead of opening on an empty card
  const hidden = { sales: !counts.sales, reviews: !counts.reviews } as Partial<Record<Tab, boolean>>;
  const shownTab: Tab = hidden[tab] ? "overview" : tab;
  const openTab = (t: string) => { setTab(t as Tab); tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  async function toggleStatus() {
    if (!p) return;
    const to = p.status === "active" ? "archived" : "active";
    if (to === "archived" && !(await confirmBox({ title: `Archive “${p.name}”?`, message: "It is hidden from the POS and the online store. Stock, history and reviews are kept, and you can publish it again any time.", confirm: "Archive product", icon: "ti-archive", tone: "warning" }))) return;
    const rec = getProduct(p.id);
    if (!rec) return;
    rec.status = to; touch(rec); save();
    toast(to === "active" ? `“${rec.name}” is live again` : `“${rec.name}” archived`);
    bump();
  }
  async function remove() {
    if (!p) return;
    if (!(await confirmBox({ title: `Delete “${p.name}”?`, message: "The product, its variants and its reviews are removed. Past orders keep their own copy of the line.", confirm: "Delete product", icon: "ti-trash", tone: "danger" }))) return;
    deleteProduct(p.id); save();
    toast(`“${p.name}” deleted`, "danger");
    setTimeout(() => navigate(all_routes.products), 700);
  }

  const tabDefs: [Tab, string, string | number][] = [
    ["overview", "Overview", ""], ["variants", "Variants & stock", counts.variants], ["sales", "Sales & orders", counts.sales || ""], ["reviews", "Reviews", counts.reviews || ""], ["activity", "Activity", ""], ["details", "Details & SEO", ""],
  ];
  const withCount = new Set<Tab>(["variants", "sales", "reviews"]);
  const tabProps = p && x ? { p, x, shop, onTab: openTab } : null;

  return (
    <>
      <ModuleHero
        group="catalog" groupTo="products" current="productDetails" icon="ti-zoom-scan" title="Product Details"
        description="Everything about one product: photos, price and margin, stock at every outlet, sales from real orders, reviews, activity and search listing, with quick actions."
        actionsClass="no-print"
        actions={<Link to={all_routes.addProduct} className="btn-primary !rounded-xl font-bold shadow-lg shadow-primary/25"><i className="ti ti-square-plus" />Add product</Link>}
      />

      <section className="oc rise rise-1 p-4 sm:p-5 no-print" aria-label="Choose a product">
        <div className="flex flex-wrap items-center gap-3">
          <label className="fld-label !mb-0" htmlFor="pd-pick">Product</label>
          <FldSelect id="pd-pick" className="fld fld-sm !w-auto min-w-[18rem] max-w-full" value={id} onChange={(e) => pick(e.target.value)}>
            {byName(rev).map((q) => <option key={q.id} value={q.id}>{q.name} · {q.sku}</option>)}
          </FldSelect>
          <div className="flex items-center gap-1" role="group" aria-label="Browse products">
            <button type="button" className="ibtn" aria-label="Previous product" title="Previous product" onClick={() => go(-1)}><i className="ti ti-chevron-left" /></button>
            <button type="button" className="ibtn" aria-label="Next product" title="Next product" onClick={() => go(1)}><i className="ti ti-chevron-right" /></button>
          </div>
          <Link to={all_routes.products} className="btn-soft ml-auto"><i className="ti ti-arrow-left" />All products</Link>
        </div>
      </section>

      <div className="space-y-5" aria-live="polite">
        <section className="pd-hero oc rise" aria-label="Product overview">
          {p && x ? (
            <Hero key={p.id} p={p} x={x} onTab={openTab} onToggleStatus={() => void toggleStatus()} onDelete={() => void remove()} />
          ) : (
            <Empty icon="ti-package-off" title="No products yet" text="Add a product to see its details here." action={<Link to={all_routes.addProduct} className="btn-primary">Add a product</Link>} />
          )}
        </section>
        {p && x && tabProps && (
          <>
            <KpiCards items={buildKpis(p, x)} />
            <div ref={tabsRef} className="tabs" role="tablist" aria-label="Product sections">
              {tabDefs.map(([key, label, n]) => (
                <button key={key} type="button" role="tab" hidden={!!hidden[key]} aria-selected={key === shownTab} className={key === shownTab ? "is-active" : ""} onClick={() => openTab(key)}>
                  {label}{withCount.has(key) && <b>{n}</b>}
                </button>
              ))}
            </div>
            <div role="tabpanel" className="space-y-5">
              {shownTab === "overview" && <OverviewTab {...tabProps} range={range} onRange={(r: Range) => setRange(r)} />}
              {shownTab === "variants" && <StockTab {...tabProps} />}
              {shownTab === "sales" && <SalesTab {...tabProps} />}
              {shownTab === "reviews" && <ReviewsTab {...tabProps} />}
              {shownTab === "activity" && <ActivityTab {...tabProps} />}
              {shownTab === "details" && <DetailsTab {...tabProps} />}
            </div>
          </>
        )}
      </div>
    </>
  );
}
