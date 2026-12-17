import { Link } from "react-router-dom";
import { OUTLETS, allProducts, brand, cat, sub, variantsOf, variantLabel } from "@/core/data/catalog";
import { all_routes } from "@/routes/all_routes";
import { ago, money, moneyShort, num } from "@/utils/format";
import { htmlToText } from "@/utils/html";
import Chip from "@/components/ui/Chip";
import StockBar from "@/components/ui/StockBar";
import Thumb from "@/components/ui/Thumb";
import { img } from "@/core/data/catalog";
import PanelDialog from "./PanelDialog";
import { STATE_LABEL, discountOf } from "./common";

function outletBreakdown(id: string): Record<string, number> {
  const out: Record<string, number> = {};
  OUTLETS.forEach((o) => { out[o.id] = 0; });
  const p = allProducts().find((x) => x.id === id);
  const vs = variantsOf(id);
  (vs.length ? vs.map((v) => v.outlets) : [p?.outlets || {}]).forEach((o) => OUTLETS.forEach((x) => { out[x.id] += o[x.id] || 0; }));
  return out;
}

interface Props {
  id: string | null;
  /** Change counter from the page, so the drawer re-reads the mutated catalog. */
  rev: number;
  onClose: () => void;
  onDelete: (id: string) => void;
}

/** Quick view drawer (the original `#quick` dialog). */
export default function QuickView({ id, rev, onClose, onDelete }: Props) {
  void rev;
  const p = id ? allProducts().find((x) => x.id === id) : undefined;
  return (
    <PanelDialog visible={!!p} onHide={onClose} drawer label="Product quick view">
      {p && <Body p={p} onClose={onClose} onDelete={onDelete} />}
    </PanelDialog>
  );
}

function Body({ p, onClose, onDelete }: { p: ReturnType<typeof allProducts>[number]; onClose: () => void; onDelete: (id: string) => void }) {
  const c = cat(p.catId), s = sub(p.subId), b = brand(p.brandId), vs = variantsOf(p.id), split = outletBreakdown(p.id);
  const margin = p.price ? Math.round(((p.price - p.cost) / p.price) * 1000) / 10 : 0;
  const off = discountOf(p), maxO = Math.max(1, ...Object.values(split));
  const src = img(p.image), desc = htmlToText(p.desc);
  return (
    <div className="dlg-panel">
      <div className="dlg-head">
        <span><Thumb image={p.image} tone={p.tone} icon={p.icon} size="3rem" /></span>
        <div className="min-w-0 flex-1"><p className="truncate text-base font-extrabold text-ink">{p.name}</p><p className="truncate text-xs text-muted">{p.sku}{b ? " · " + b.name : ""}</p></div>
        <button type="button" className="ibtn" onClick={onClose} aria-label="Close"><i className="ti ti-x" /></button>
      </div>
      <div className="dlg-body space-y-5">
        <div className={`pcard-media tone-${p.tone} overflow-hidden rounded-2xl`} style={{ aspectRatio: "16/9" }}>
          {src ? <img src={src} alt={p.name} /> : <i className={`ti ${p.icon}`} />}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="kpi-label">Selling price</p>
            <p className="text-3xl font-extrabold tracking-tight tabular-nums text-ink">{money(p.price)}{p.compare && p.compare > p.price ? <> <s className="text-sm font-medium text-muted">{money(p.compare)}</s></> : null}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">{off ? <span className="chip chip-gold">{off}% off</span> : null}<span className="chip chip-sky">Margin {margin}%</span><Chip status={p.status} /></div>
        </div>
        <dl className="grid grid-cols-3 gap-2 text-center">
          <div className="row-tint tone-gold py-2.5"><dt className="text-[10px] text-muted">Sold / month</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{num(p.sold)}</dd></div>
          <div className="row-tint tone-sage py-2.5"><dt className="text-[10px] text-muted">Revenue / mo</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{moneyShort(p.revenue)}</dd></div>
          <div className="row-tint tone-sky py-2.5"><dt className="text-[10px] text-muted">Rating</dt><dd className="text-sm font-extrabold tabular-nums text-ink">{p.reviews ? p.rating.toFixed(1) + " ★" : "—"}</dd></div>
        </dl>
        <section>
          <h3 className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted"><span>Stock by outlet</span><span className="normal-case tracking-normal text-ink">{num(p.total)} units · {STATE_LABEL[p.state]}</span></h3>
          <ul className="space-y-2">
            {OUTLETS.map((o) => (
              <li key={o.id} className="grid grid-cols-[7.5rem_1fr_2.5rem] items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-muted"><i className={`ti ${o.icon}`} />{o.name}</span>
                <StockBar total={split[o.id]} reorder={p.reorder / 4} max={maxO} />
                <b className="text-right tabular-nums text-ink">{split[o.id]}</b>
              </li>
            ))}
          </ul>
        </section>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
          <div><dt className="text-muted">Category</dt><dd className="font-semibold text-ink">{c ? c.name : "—"}{s ? " / " + s.name : ""}</dd></div>
          <div><dt className="text-muted">Brand</dt><dd className="font-semibold text-ink">{b ? b.name : "—"}</dd></div>
          <div><dt className="text-muted">Barcode</dt><dd className="font-semibold tabular-nums text-ink">{p.barcode || "—"}</dd></div>
          <div><dt className="text-muted">Reorder point</dt><dd className="font-semibold text-ink">{p.reorder} units</dd></div>
          <div><dt className="text-muted">Created</dt><dd className="font-semibold text-ink">{ago(p.createdAt)}</dd></div>
          <div><dt className="text-muted">Updated</dt><dd className="font-semibold text-ink">{ago(p.updatedAt)}</dd></div>
        </dl>
        {vs.length > 0 && (
          <section>
            <h3 className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted"><span>{vs.length} variants</span><Link className="normal-case tracking-normal text-primary hover:underline" to={`${all_routes.productVariants}?product=${p.id}`}>Manage</Link></h3>
            <div className="flex flex-wrap gap-1.5">
              {vs.slice(0, 8).map((v) => <span key={v.id} className="opt-chip">{variantLabel(v)}</span>)}
              {vs.length > 8 && <span className="tag">+{vs.length - 8} more</span>}
            </div>
          </section>
        )}
        {desc && <section><h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted">Description</h3><p className="text-xs leading-relaxed text-muted">{desc.slice(0, 220)}</p></section>}
        {p.tags.length > 0 && <div className="flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="tag">#{t}</span>)}</div>}
      </div>
      <div className="dlg-foot !justify-between">
        <button type="button" className="btn-soft !text-[#c4402a]" onClick={() => onDelete(p.id)}><i className="ti ti-trash" />Delete</button>
        <div className="flex gap-2">
          <Link to={`${all_routes.productDetails}?id=${p.id}`} className="btn-soft"><i className="ti ti-zoom-scan" />Full page</Link>
          <Link to={`${all_routes.inventory}?q=${encodeURIComponent(p.sku)}`} className="btn-soft"><i className="ti ti-building-warehouse" />Stock</Link>
          <Link to={`${all_routes.addProduct}?id=${p.id}`} className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-pencil" />Edit product</Link>
        </div>
      </div>
    </div>
  );
}
