import { useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { img, type Product } from "@/core/data/catalog";
import { ago, fmtDate, money, moneyShort, num, plural } from "@/utils/format";
import Chip from "@/components/ui/Chip";
import Stars from "@/components/ui/Stars";
import type { Insights } from "./insights";
import { firstPara } from "./insights";
import { CopyBtn, Fact, copyText, dimsText, upper } from "./ui";

function Barcode({ code }: { code: string }) {
  let x = 4;
  const bars: { x: number; w: number }[] = [];
  String(code).split("").forEach((ch, i) => {
    const d = Number(ch) || 0;
    [1 + (d % 3), 1 + ((d + i) % 2)].forEach((w, k) => { if (k === 0) bars.push({ x, w }); x += w + 1.4; });
  });
  return (
    <svg viewBox={`0 0 ${x + 4} 34`} className="pd-barcode" role="img" aria-label={`Barcode ${code}`} preserveAspectRatio="none" fill="currentColor">
      {bars.map((b, i) => <rect key={i} x={b.x} y={0} width={b.w} height={34} />)}
    </svg>
  );
}

interface View { src?: string; z?: number; xx?: string; y?: string }

interface Props {
  p: Product;
  x: Insights;
  onTab: (t: string) => void;
  onToggleStatus: () => void;
  onDelete: () => void;
}

/** Product overview: gallery, identity, price box, key facts, actions and the details strip. */
export default function Hero({ p, x, onTab, onToggleStatus, onDelete }: Props) {
  const src = img(p.image), extra = (p.images || []).map(img).filter(Boolean), gallery = [src, ...extra].filter(Boolean);
  const off = p.compare && p.compare > p.price ? Math.round((1 - p.price / p.compare) * 100) : 0;
  const views: View[] = gallery.length > 1 ? gallery.map((g) => ({ src: g })) : [{ z: 1, xx: "50%", y: "50%" }, { z: 1.9, xx: "22%", y: "28%" }, { z: 1.9, xx: "78%", y: "72%" }, { z: 2.4, xx: "50%", y: "50%" }];
  const [view, setView] = useState(0);
  const lightbox = useRef<HTMLDialogElement>(null);
  const cur = views[view] || views[0];
  const mainSrc = cur.src || src;
  const mainStyle = { "--z": cur.z || 1, "--x": cur.xx || "50%", "--y": cur.y || "50%" } as CSSProperties;
  const descFull = firstPara(p.desc), desc = descFull.slice(0, 170);
  const st = ({ out: ["Out of stock", "#d0643f"], low: ["Low stock", "#e0a030"], ok: ["In stock", "#4f9a6a"], over: ["Overstock", "#4f86b5"] } as Record<string, [string, string]>)[x.state] || ["In stock", "#4f9a6a"];
  const channels: [keyof Product["channels"], string, string][] = [["pos", "POS", "ti-device-desktop"], ["online", "Online", "ti-world"], ["market", "Marketplace", "ti-building-store"]];
  const optionCount = new Set(x.vs.flatMap((v) => Object.keys(v.options || {}))).size;
  const strip: [string, string, string][] = [
    ["ti-calendar-plus", "Created", fmtDate(p.createdAt)], ["ti-clock-edit", "Last edited", ago(p.updatedAt)], ["ti-receipt-tax", "Tax", `GST ${x.rate}% included`],
    ["ti-weight", "Weight", `${p.weight || 0} kg`], ["ti-ruler-measure", "Size", dimsText(p)], ["ti-truck-delivery", "Shipping", upper(String(p.shipClass || "standard"))],
  ];

  return (
    <>
      <div className={`pd-cover tone-${p.tone}`} aria-hidden="true"><span className="pd-orb" /></div>
      <div className={`pd-body tone-${p.tone}`}>
        <div className="pd-gallery">
          <button type="button" className="pd-stage" aria-label={`Enlarge the image of ${p.name}`} disabled={!src} onClick={() => lightbox.current?.showModal()}>
            {src ? <img src={mainSrc} alt={p.name} style={mainStyle} /> : <i className={`ti ${p.icon || "ti-package"} pd-stage-ico`} />}
            <span className="pd-badges"><Chip status={p.status} /></span>
            {off ? <span className="pd-off">-{off}%</span> : null}
            {x.rank > 0 && x.rank <= 3 ? <span className="pd-rank"><i className="ti ti-flame" />#{x.rank} best seller</span> : null}
            {src ? <span className="pd-zoom"><i className="ti ti-zoom-in" /></span> : null}
          </button>
          {src && (
            <div className="pd-thumbs" role="group" aria-label="Image views">
              {views.map((v, i) => (
                <button key={i} type="button" className={`pd-thumb ${i === view ? "is-active" : ""}`} aria-label={`View ${i + 1}`} onClick={() => setView(i)}>
                  <img src={v.src || src} alt="" loading="lazy" style={{ "--z": v.z || 1, "--x": v.xx || "50%", "--y": v.y || "50%" } as CSSProperties} />
                </button>
              ))}
            </div>
          )}
          <div className="pd-ids">
            <div className="pd-id"><span>SKU</span><b>{p.sku}</b><CopyBtn text={p.sku} /></div>
            <div className="pd-id pd-id-code">{p.barcode ? <Barcode code={p.barcode} /> : null}<b>{p.barcode || "No barcode"}</b>{p.barcode ? <CopyBtn text={p.barcode} /> : null}</div>
          </div>
        </div>
        <div className="pd-info">
          <div className="flex flex-wrap items-center gap-1.5">
            {x.c && <Link to={`${all_routes.categories}?q=${encodeURIComponent(x.c.name)}`} className={`pd-crumb tone-${x.c.tone}`}><i className={`ti ${x.c.icon}`} style={{ color: "var(--tone)" }} />{x.c.name}</Link>}
            {x.s && <Link to={`${all_routes.subCategories}?q=${encodeURIComponent(x.s.name)}`} className="pd-crumb">{x.s.name}</Link>}
            {x.b && <Link to={`${all_routes.brands}?q=${encodeURIComponent(x.b.name)}`} className="pd-crumb"><i className="ti ti-award text-primary" />{x.b.name}</Link>}
          </div>
          <h2 className="pd-title">{p.name}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5"><Stars rating={x.score} /><b className="text-ink">{x.score ? x.score.toFixed(1) : "—"}</b><a href="#" className="hover:text-primary" onClick={(e) => { e.preventDefault(); onTab("reviews"); }}>({plural(x.count, "review")})</a></span>
            <span className="inline-flex items-center gap-1.5"><i className="ti ti-flame" /><b className="text-ink">{num(p.sold)}</b> sold / month</span>
            <span className="inline-flex items-center gap-1.5"><i className="ti ti-heart" /><b className="text-ink">{x.wishers.length}</b> wishlisted</span>
          </div>
          {desc && <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-muted">{desc}{descFull.length > 170 ? "…" : ""}</p>}
          <div className="pd-pricebox">
            <div><p className="pd-price">{money(p.price)}</p><p className="mt-0.5 text-[11px] text-muted">Incl. GST {x.rate}% · {money(x.net)} before tax</p></div>
            {off ? <div className="pd-was"><s>{money(p.compare)}</s><span className="chip chip-up">Save {money((p.compare || 0) - p.price)} · {off}%</span></div> : null}
            <div className="pd-margin"><p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">Margin</p><p className="text-lg font-extrabold tabular-nums text-ink">{x.margin}%</p><p className="text-[11px] text-muted">{money(x.profit)} per unit</p></div>
          </div>
          <div className="pd-facts">
            <Fact icon="ti-building-warehouse" label="In stock" value={<><span style={{ color: st[1] }}>{num(x.total)}</span> units</>} note={st[0]} tone={x.state === "ok" ? "sage" : x.state === "low" ? "gold" : x.state === "out" ? "clay" : "sky"} />
            <Fact icon="ti-bell-ringing" label="Reorder level" value={num(p.reorder)} note={x.cover != null ? `${x.cover} days of cover` : "Alert when stock falls to this"} tone="sky" />
            <Fact icon="ti-versions" label="Variants" value={x.vs.length || "—"} note={x.vs.length ? plural(optionCount, "option") : "Single item"} tone="plum" />
            <Fact icon="ti-coins" label="Stock value" value={moneyShort(x.total * p.cost)} note={`${moneyShort(x.total * p.price)} at retail`} tone="gold" />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {channels.map(([k, t, i]) => <span key={k} className={`chip ${p.channels?.[k] ? "chip-up" : "chip-muted"}`}><i className={`ti ${i}`} />{t}</span>)}
            {(p.tags || []).slice(0, 4).map((t) => <span key={t} className="tag"><i className="ti ti-hash" />{t}</span>)}
          </div>
          <div className="pd-actions no-print">
            <Link to={`${all_routes.addProduct}?id=${p.id}`} className="btn-primary !rounded-xl !px-4 !py-2.5 font-bold shadow-lg shadow-primary/25"><i className="ti ti-pencil" />Edit product</Link>
            <Link to={`${all_routes.inventory}?q=${encodeURIComponent(p.sku)}`} className="btn-soft"><i className="ti ti-building-warehouse" />Stock</Link>
            <Link to={`${all_routes.productVariants}?product=${p.id}`} className="btn-soft"><i className="ti ti-versions" />Variants</Link>
            <Link to={`${all_routes.productReviews}?product=${p.id}`} className="btn-soft"><i className="ti ti-star" />Reviews</Link>
            <button type="button" className="btn-soft" onClick={() => void copyText(`${window.location.origin}${window.location.pathname}?id=${p.id}`)}><i className="ti ti-link" />Copy link</button>
            <button type="button" className="btn-soft" onClick={onToggleStatus}><i className={`ti ${p.status === "active" ? "ti-archive" : "ti-rocket"}`} />{p.status === "active" ? "Archive" : "Publish"}</button>
            <button type="button" className="btn-soft !text-danger" onClick={onDelete}><i className="ti ti-trash" />Delete</button>
          </div>
        </div>
      </div>
      <div className="pd-strip">
        {strip.map(([i, l, v]) => <div key={l} className="pd-strip-item"><i className={`ti ${i}`} /><div><p>{l}</p><b>{v}</b></div></div>)}
      </div>
      <dialog
        ref={lightbox} className="pd-lightbox" aria-label="Product image"
        onClick={(e) => { if (e.target === lightbox.current || (e.target as HTMLElement).closest(".pd-lb-close")) lightbox.current?.close(); }}
      >
        <button type="button" className="ibtn pd-lb-close" aria-label="Close"><i className="ti ti-x" /></button>
        <img src={mainSrc} alt={p.name} />
      </dialog>
    </>
  );
}
