import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { OUTLETS, type Product, type Review } from "@/core/data/catalog";
import { ago, money, num, plural } from "@/utils/format";
import Chip from "@/components/ui/Chip";
import Empty from "@/components/ui/Empty";
import Stars from "@/components/ui/Stars";
import Thumb from "@/components/ui/Thumb";
import type { Insights } from "./insights";
import { clamp } from "./insights";
import { Card, CustAvatar, Dl, Metric, TabBtn, dimsText } from "./ui";

/* Cards used by more than one tab. */

export function OutletsCard({ p, x, onTab }: { p: Product; x: Insights; onTab: (t: string) => void }) {
  const max = Math.max(1, ...x.outlets.map((o) => o.qty)), reorderEach = Math.max(1, Math.round(p.reorder / OUTLETS.length));
  return (
    <Card icon="ti-building-warehouse" title="Stock by outlet" aside={<TabBtn tab="variants" onTab={onTab}>Details</TabBtn>}>
      <ul className="space-y-3">
        {x.outlets.map((o) => {
          const st = o.qty <= 0 ? "out" : o.qty <= reorderEach ? "low" : "ok", tone = { out: "clay", low: "gold", ok: "sage" }[st];
          return (
            <li key={o.id} className={`bar-row tone-${tone}`}>
              <span className="flex items-center gap-1.5 truncate font-semibold text-ink"><i className={`ti ${o.icon}`} style={{ color: "var(--tone)" }} />{o.name}</span>
              <span className="track"><span style={{ width: `${Math.round((o.qty / max) * 100)}%` }} /></span>
              <b className="tabular-nums text-ink">{num(o.qty)}</b>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 flex items-center justify-between rounded-xl bg-surface-2 p-3 text-xs"><span className="text-muted">Total on hand</span><b className="text-sm tabular-nums text-ink">{num(x.total)} units</b></div>
    </Card>
  );
}

export function ReviewCard({ r }: { r: Review }) {
  return (
    <article className="rev-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Stars rating={r.rating} />
            {r.verified && <span className="tag"><i className="ti ti-rosette-discount-check" />Verified buyer</span>}
            <Chip status={r.status} />
            {r.photos ? <span className="tag"><i className="ti ti-photo" />{r.photos}</span> : null}
          </div>
          <p className="mt-2 text-[13px] font-bold text-ink">{r.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">{r.body}</p>
          <p className="mt-2 text-[11px] text-muted">{r.name}{r.city ? " · " + r.city : ""} · {ago(r.date)}{r.helpful ? ` · ${r.helpful} found this helpful` : ""}</p>
        </div>
      </div>
      {r.reply && <div className="mt-3 rounded-xl bg-surface-2 p-3 text-xs text-muted"><b className="text-ink">Store reply</b><br />{r.reply.text}</div>}
    </article>
  );
}

export function RatingCard({ x }: { x: Insights }) {
  const max = Math.max(1, ...x.dist);
  return (
    <Card icon="ti-star" title="Rating breakdown">
      <div className="flex items-center gap-4">
        <div className="text-center">
          <p className="text-4xl font-extrabold leading-none tabular-nums text-ink">{x.score ? x.score.toFixed(1) : "—"}</p>
          <div className="mt-1.5"><Stars rating={x.score} /></div>
          <p className="mt-1 text-[11px] text-muted">{plural(x.count, "review")}</p>
        </div>
        <ul className="min-w-0 flex-1 space-y-2">
          {[5, 4, 3, 2, 1].map((n, i) => (
            <li key={n} className="bar-row tone-gold"><span className="font-semibold text-ink">{n} ★</span><span className="track"><span style={{ width: `${Math.round((x.dist[i] / max) * 100)}%` }} /></span><b className="tabular-nums text-ink">{num(x.dist[i])}</b></li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

export function WishCard({ x }: { x: Insights }) {
  return (
    <Card icon="ti-heart" title="Demand">
      <dl className="grid grid-cols-2 gap-2.5"><Metric label="Wishlisted by" value={x.wishers.length} tone="clay" icon="ti-heart" /><Metric label="Buyers" value={x.buyers.size} tone="sky" icon="ti-users" /></dl>
      {x.wishers.length ? (
        <div className="mt-3 flex items-center gap-2">
          <div className="flex -space-x-2">{x.wishers.slice(0, 5).map((c) => <span key={c.id} className="inline-block" title={c.name}><CustAvatar c={c} size="2.1rem" /></span>)}</div>
          <span className="text-[11px] text-muted">{x.wishers.length > 5 ? `+${x.wishers.length - 5} more` : "saved it"}</span>
        </div>
      ) : <p className="mt-3 text-[11px] text-muted">Nobody has saved this to a wishlist yet.</p>}
    </Card>
  );
}

export function AboutCard({ p, x, html }: { p: Product; x: Insights; html: string }) {
  return (
    <Card icon="ti-file-description" title="About this product" aside={<Link to={`${all_routes.addProduct}?id=${p.id}`} className="text-xs font-semibold text-primary hover:underline">Edit details</Link>}>
      {/* html was cleaned by sanitizeHtml: only basic formatting tags remain */}
      <div className="pd-prose" dangerouslySetInnerHTML={{ __html: html || "<p>No description yet.</p>" }} />
      {(p.tags || []).length > 0 && <div className="mt-4 flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="tag"><i className="ti ti-hash" />{t}</span>)}</div>}
      <div className="mt-5">
        <Dl rows={[["Brand", x.b ? x.b.name : "—"], ["Category", x.c ? x.c.name + (x.s ? " › " + x.s.name : "") : "—"], ["Weight", `${p.weight || 0} kg`], ["Dimensions", dimsText(p)], ["Shipping class", p.shipClass || "standard"], ["Tax", `GST ${x.rate}% included`]]} />
      </div>
    </Card>
  );
}

export function PriceCard({ p, x }: { p: Product; x: Insights }) {
  const cost = clamp(p.cost / p.price, 0, 1), gst = clamp(x.gst / p.price, 0, 1), profit = clamp(1 - cost - gst, 0, 1);
  const key = (c: string, l: string, v: number, pc: number) => (
    <li className="flex items-center justify-between gap-3 text-xs"><span className="inline-flex items-center gap-2 text-muted"><i className="size-2.5 rounded-full" style={{ background: c }} />{l}</span><span className="font-semibold text-ink tabular-nums">{money(v)} <span className="font-normal text-muted">· {Math.round(pc * 100)}%</span></span></li>
  );
  const seg = (w: number, c: string) => <span style={{ width: `${(w * 100).toFixed(1)}%`, background: c }} />;
  return (
    <Card icon="ti-coin-rupee" title="Price & margin">
      <div className="pd-comp" role="img" aria-label="How the price splits into cost, GST and profit">{seg(cost, "#6b7fb8")}{seg(gst, "#e0a030")}{seg(profit, "#4f9a6a")}</div>
      <ul className="mt-4 space-y-2.5">{key("#6b7fb8", "Cost price", p.cost, cost)}{key("#e0a030", `GST ${x.rate}%`, x.gst, gst)}{key("#4f9a6a", "Profit", Math.max(0, x.profit - x.gst), profit)}</ul>
      <div className="mt-4"><Dl rows={[["Selling price", money(p.price)], ["Compare-at price", p.compare ? money(p.compare) : "—"], ["Before tax", money(x.net)], ["Markup on cost", p.cost ? Math.round((p.price / p.cost - 1) * 100) + "%" : "—"]]} /></div>
    </Card>
  );
}

export function RelatedCard({ x }: { x: Insights }) {
  const list = x.related.length ? x.related : x.popular;
  return (
    <Card icon="ti-layout-grid" title={x.related.length ? "More in " + (x.c ? x.c.name : "this category") : "Popular in the store"}>
      <ul className="space-y-2">
        {list.map((r) => (
          <li key={r.id}>
            <Link to={`${all_routes.productDetails}?id=${r.id}`} className={`li-row tone-${r.tone}`}>
              <Thumb image={r.image} tone={r.tone} icon={r.icon} size="2.4rem" />
              <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{r.name}</p><p className="text-[11px] text-muted">{money(r.price)} · {num(r.sold)} sold / month</p></div>
              <Chip status={r.state} />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function NoReviews() {
  return <Empty icon="ti-message-off" title="No reviews yet" text="Approved customer reviews show up here." />;
}
