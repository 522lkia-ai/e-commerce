import { useState } from "react";
import { Link } from "react-router-dom";
import { image_path } from "@/environment";
import { all_routes } from "@/routes/all_routes";
import { PRODUCT_TABS, SHOWCASE, type ProductGroup, type ShowcaseProduct } from "./data";

function ProductCard({ p, hidden }: { p: ShowcaseProduct; hidden: boolean }) {
  return (
    <article className="product-card relative rounded-2xl border border-line bg-surface p-3" hidden={hidden}>
      <div className={`product-art grid h-36 place-items-center bg-gradient-to-br ${p.art}`}>
        <span className="product-photo"><img src={`${image_path}/products/${p.image}`} alt={p.alt} loading="lazy" /></span>
        <span className={`badge badge-${p.badgeTone} absolute left-2 top-2 !px-2 !py-0.5 !text-[10px] normal-case tracking-normal`}>{p.badge}</span>
        <details className="absolute right-2 top-2">
          <summary className="grid size-8 cursor-pointer list-none place-items-center rounded-lg bg-surface/80 text-muted backdrop-blur transition hover:text-ink [&::-webkit-details-marker]:hidden" aria-label="Product actions"><i className="ti ti-dots-vertical" /></summary>
          <div className="absolute right-0 z-20 mt-1.5 w-40 rounded-xl border border-line bg-surface p-1 shadow-xl">
            <Link to={all_routes.products} className="nav-link !py-1.5 !text-xs"><i className="ti ti-eye" />View product</Link>
            <Link to={all_routes.inventory} className="nav-link !py-1.5 !text-xs"><i className="ti ti-box" />Restock</Link>
            <Link to={all_routes.addProduct} className="nav-link !py-1.5 !text-xs"><i className="ti ti-copy" />Duplicate</Link>
          </div>
        </details>
      </div>
      <div className="mt-3 px-1">
        <div className="flex items-center justify-between gap-2 text-[11px] text-muted"><span>{p.category} · {p.sku}</span><span className="text-amber-500">{p.rating}</span></div>
        <h3 className="mt-0.5 truncate font-semibold text-ink">{p.name}</h3>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-bold tabular-nums text-ink">{p.price}</span>
          {p.spark ? (
            <svg viewBox="0 0 60 20" className="h-5 w-14" aria-hidden="true"><polyline className="spark-draw" pathLength="100" points={p.spark.points} fill="none" stroke={p.spark.color} strokeWidth="2" strokeLinecap="round" /></svg>
          ) : (
            <span className="text-[11px] text-muted">Just listed</span>
          )}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 text-center text-[11px]">
          <div><p className={`font-bold tabular-nums ${p.stockTone}`}>{p.stock}</p><p className="text-muted">In stock</p></div>
          <div><p className="font-bold tabular-nums text-ink">{p.sold}</p><p className="text-muted">Sold</p></div>
          <div><p className={`font-bold tabular-nums ${p.trend === "—" ? "text-ink" : "text-success"}`}>{p.trend}</p><p className="text-muted">Trend</p></div>
        </div>
      </div>
    </article>
  );
}

export default function ProductShowcase() {
  const [tab, setTab] = useState<ProductGroup>("best");
  return (
    <section className="space-y-5" aria-labelledby="products-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary dark:text-primary-light">Catalog</p>
          <h2 id="products-title" className="mt-1 text-3xl font-extrabold tracking-tight text-ink">Product Showcase</h2>
        </div>
        <div className="seg overflow-x-auto" role="tablist" aria-label="Product view">
          {PRODUCT_TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} className={tab === t.key ? "is-active" : undefined} onClick={() => setTab(t.key)}>{t.label}</button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {SHOWCASE.map((p) => <ProductCard key={p.sku} p={p} hidden={!p.groups.includes(tab)} />)}
      </div>
    </section>
  );
}
