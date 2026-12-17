import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { OUTLETS, img, outletName, stockState, variantLabel, type Product } from "@/core/data/catalog";
import { ago, fmtDateTime, money, moneyShort, num, plural } from "@/utils/format";
import { sanitizeHtml } from "@/utils/html";
import Chip from "@/components/ui/Chip";
import Empty from "@/components/ui/Empty";
import StockBar from "@/components/ui/StockBar";
import Thumb from "@/components/ui/Thumb";
import { AboutCard, NoReviews, OutletsCard, PriceCard, RatingCard, RelatedCard, ReviewCard, WishCard } from "./cards";
import { CHANNEL, FEED_ICONS, MOVE, RANGES, bucketize, plainText, type Insights, type Range } from "./insights";
import type { ShopData } from "./shop";
import { Card, CopyBtn, CustAvatar, CustLink, DateCell, Dl, FLUSH, Metric, OrderChip, OrderLink, RouteLink, TabBtn, dimsText } from "./ui";

interface TabProps { p: Product; x: Insights; shop: ShopData; onTab: (t: string) => void }

/* ================= overview ================= */
function SalesCard({ x, range, onRange }: { x: Insights; range: string; onRange: (r: Range) => void }) {
  const rg = (range || (["w12", "m6", "all"] as Range[]).find((r) => bucketize(x.lines, r).total > 0) || "w12") as Range;
  const tr = bucketize(x.lines, rg), noOrders = x.lines.length === 0, unit = rg === "w12" ? "week" : "month";
  const max = Math.max(1, ...tr.spans.map((b) => b.paid + b.open + b.lost)), best = tr.spans.reduce((m, b) => (b.paid > m.paid ? b : m), tr.spans[0]);
  const ghost = [34, 52, 41, 68, 55, 76, 48, 63, 58, 72, 44, 66];
  return (
    <Card
      icon="ti-chart-bar" title="Sales from orders"
      aside={(
        <div className="seg no-print" role="group" aria-label="Chart range">
          {RANGES.map(([k, label]) => <button key={k} type="button" className={k === rg ? "is-active" : ""} aria-pressed={k === rg} onClick={() => onRange(k)}>{label}</button>)}
        </div>
      )}
    >
      <div className="tr-wrap">
        <div className="tr-plot">
          {tr.spans.map((b, i) => {
            const tot = b.paid + b.open + b.lost;
            const seg = (v: number, cls: string) => (v ? <span className={cls} style={{ height: `${((v / tot) * 100).toFixed(1)}%` }} /> : null);
            const ratio = noOrders ? ghost[i % ghost.length] / 100 : tot ? Math.max(0.07, tot / max) : 0.02;
            const tip = tot ? `${b.label}: ${plural(b.n, "order line")} · ${num(b.units)} units · paid ${money(b.paid)}${b.open ? " · awaiting " + money(b.open) : ""}${b.lost ? " · cancelled or returned " + money(b.lost) : ""}` : `${b.label}: no orders`;
            return (
              <div key={b.label + i} className={`tr-col${tot ? "" : " is-empty"}${noOrders ? " is-ghost" : ""}`} title={tip}>
                <small>{tot ? moneyShort(tot) : ""}</small>
                <div className="tr-bar" style={{ height: `calc((100% - 1.35rem) * ${ratio.toFixed(3)})` }}>{noOrders ? null : <>{seg(b.paid, "tr-paid")}{seg(b.open, "tr-open")}{seg(b.lost, "tr-lost")}</>}</div>
              </div>
            );
          })}
        </div>
        <div className="tr-axis">{tr.spans.map((b, i) => <span key={b.label + i}>{b.label}</span>)}</div>
        {noOrders ? (
          <div className="tr-note"><div className="tr-note-box">
            <span className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-xl text-primary"><i className="ti ti-chart-line" /></span>
            <p className="mt-2.5 text-sm font-bold text-ink">No orders yet</p>
            <p className="mt-0.5 max-w-[15rem] text-[11px] leading-snug text-muted">Sales will chart here once customers order this product.</p>
            <Link to={all_routes.pos} className="btn-primary mt-3 !rounded-xl !px-3.5 !py-2 text-xs"><i className="ti ti-cash-register" />Open the POS</Link>
          </div></div>
        ) : !tr.total ? <div className="tr-note"><p className="rounded-full bg-surface/90 px-3 py-1.5 text-[11px] font-semibold text-muted shadow-sm">No orders in this period</p></div> : null}
      </div>
      {!noOrders && (
        <p className="tr-legend">
          <span><i className="tr-paid" />Paid</span>
          {tr.open ? <span><i className="tr-open" />Awaiting payment or acceptance</span> : null}
          {tr.lost ? <span><i className="tr-lost" />Cancelled or returned</span> : null}
        </p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Metric label="Revenue" value={money(tr.paid)} tone="sage" icon="ti-circle-check" />
        <Metric label="Units sold" value={num(tr.units)} tone="gold" icon="ti-package" />
        <Metric label="Awaiting" value={money(tr.open)} tone="sky" icon="ti-hourglass" />
        <Metric label={"Best " + unit} value={best && best.paid ? money(best.paid) : "—"} tone="plum" icon="ti-trophy" />
      </dl>
    </Card>
  );
}

export function OverviewTab({ p, x, onTab, range, onRange }: TabProps & { range: string; onRange: (r: Range) => void }) {
  const hasTogether = x.together.length > 0;
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="space-y-5 xl:col-span-2">
        {x.lines.length > 0 && <SalesCard x={x} range={range} onRange={onRange} />}
        <AboutCard p={p} x={x} html={sanitizeHtml(p.desc || "")} />
        <div className={`grid gap-5 ${hasTogether ? "md:grid-cols-2" : ""}`}>
          <OutletsCard p={p} x={x} onTab={onTab} />
          {hasTogether && (
            <Card icon="ti-basket" title="Bought together">
              <ul className="space-y-2">
                {x.together.map((t) => (
                  <li key={t.p.id}>
                    <Link to={`${all_routes.productDetails}?id=${t.p.id}`} className={`li-row tone-${t.p.tone}`}>
                      <Thumb image={t.p.image} tone={t.p.tone} icon={t.p.icon} size="2.6rem" />
                      <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{t.p.name}</p><p className="text-[11px] text-muted">{money(t.p.price)} · in {plural(t.n, "order")} together</p></div>
                      <i className="ti ti-arrow-up-right text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        {x.approved.length > 0 && (
          <Card icon="ti-message-star" title="Customer reviews" aside={x.reviews.length > 3 ? <TabBtn tab="reviews" onTab={onTab}>All {x.reviews.length}</TabBtn> : undefined}>
            <div className="space-y-3">{x.approved.slice(0, 3).map((r) => <ReviewCard key={r.id} r={r} />)}</div>
          </Card>
        )}
      </div>
      <div className="space-y-5">
        <PriceCard p={p} x={x} />
        {x.count > 0 && <RatingCard x={x} />}
        <WishCard x={x} />
        <RelatedCard x={x} />
      </div>
    </div>
  );
}

/* ================= variants & stock ================= */
export function StockTab({ p, x, onTab }: TabProps) {
  const head = (
    <tr>
      <th className="pl-5">Variant</th><th>SKU</th><th className="num">Price</th>
      {OUTLETS.map((o) => <th key={o.id} className="num">{o.name.split(" ")[0]}</th>)}
      <th className="num">Total</th><th className="pr-5">Status</th>
    </tr>
  );
  const target = Math.max(p.reorder * 3, 1), suggest = Math.max(0, Math.ceil((target - x.total) / 10) * 10);
  const invLink = `${all_routes.inventory}?q=${encodeURIComponent(p.sku)}`;
  return (
    <div className="space-y-5">
      {x.vs.length ? (
        <Card icon="ti-versions" title="Variants" aside={<RouteLink to={`${all_routes.productVariants}?product=${p.id}`}>Manage variants</RouteLink>} className={FLUSH}>
          <div className="overflow-x-auto">
            <table className="tbl" style={{ minWidth: "48rem" }}>
              <thead>{head}</thead>
              <tbody>
                {x.vs.map((v) => {
                  const t = OUTLETS.reduce((s, o) => s + (v.outlets?.[o.id] || 0), 0), st = stockState(t, v.reorder ?? Math.max(2, Math.round(p.reorder / x.vs.length)));
                  return (
                    <tr key={v.id}>
                      <td className="pl-5 font-semibold text-ink">{variantLabel(v)}</td><td className="font-mono text-[11px]">{v.sku}</td><td className="num">{money(v.price)}</td>
                      {OUTLETS.map((o) => <td key={o.id} className="num tabular-nums">{num(v.outlets?.[o.id] || 0)}</td>)}
                      <td className="num"><b>{num(t)}</b></td><td className="pr-5"><Chip status={st} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card icon="ti-versions" title="Single SKU" aside={<RouteLink to={`${all_routes.productVariants}?product=${p.id}`}>Set up variants</RouteLink>} className={FLUSH}>
          <div className="overflow-x-auto">
            <table className="tbl" style={{ minWidth: "48rem" }}>
              <thead>{head}</thead>
              <tbody>
                <tr>
                  <td className="pl-5 font-semibold text-ink">Standard</td><td className="font-mono text-[11px]">{p.sku}</td><td className="num">{money(p.price)}</td>
                  {x.outlets.map((o) => <td key={o.id} className="num tabular-nums">{num(o.qty)}</td>)}
                  <td className="num"><b>{num(x.total)}</b></td><td className="pr-5"><Chip status={x.state} /></td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="border-t border-line px-5 py-3 text-[11px] text-muted">Sold as one item with no size or colour options. Add variants to track each option separately.</p>
        </Card>
      )}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-1">
          <Card icon="ti-calendar-stats" title="Reorder planner" aside={<RouteLink to={invLink}>Open inventory</RouteLink>}>
            <div className="flex items-end justify-between gap-3">
              <div><p className="text-3xl font-extrabold leading-none tabular-nums text-ink">{num(x.total)}</p><p className="mt-1 text-[11px] text-muted">units on hand · reorder at {num(p.reorder)}</p></div>
              <Chip status={x.state} />
            </div>
            <div className="mt-4"><StockBar total={x.total} reorder={p.reorder} max={target} /></div>
            <dl className="mt-4 grid grid-cols-2 gap-2.5">
              <Metric label="Days of cover" value={x.cover != null ? x.cover : "—"} tone="sky" icon="ti-hourglass" />
              <Metric label="Suggested order" value={suggest ? num(suggest) + " units" : "None needed"} tone={suggest ? "gold" : "sage"} icon="ti-truck-loading" />
              <Metric label="Stock at cost" value={money(x.total * p.cost)} tone="plum" icon="ti-coins" />
              <Metric label="Stock at retail" value={money(x.total * p.price)} tone="sage" icon="ti-tag" />
            </dl>
          </Card>
        </div>
        <div className="xl:col-span-2"><OutletsCard p={p} x={x} onTab={onTab} /></div>
      </div>
      <Card icon="ti-arrows-exchange" title="Stock movements" aside={<RouteLink to={invLink}>Full log</RouteLink>} className={FLUSH}>
        {x.moves.length ? (
          <div className="overflow-x-auto">
            <table className="tbl" style={{ minWidth: "40rem" }}>
              <thead><tr><th className="pl-5">When</th><th>Type</th><th>SKU</th><th className="num">Qty</th><th>Outlet</th><th className="pr-5">By</th></tr></thead>
              <tbody>
                {x.moves.slice(0, 10).map((m) => {
                  const [cls, lab] = MOVE[m.type] || ["chip-muted", m.type];
                  return (
                    <tr key={m.id}>
                      <td className="pl-5"><p className="whitespace-nowrap text-xs font-semibold text-ink">{fmtDateTime(m.t)}</p><p className="text-[11px] text-muted">{ago(m.t)}</p></td>
                      <td><span className={`chip ${cls}`}>{lab}</span></td>
                      <td className="font-mono text-[11px]">{m.sku}</td>
                      <td className="num"><b className={m.type === "transfer" ? "text-ink" : m.qty > 0 ? "text-emerald-700" : "text-orange-700"}>{m.type === "transfer" ? num(m.qty) : (m.qty > 0 ? "+" : "−") + num(Math.abs(m.qty))}</b></td>
                      <td className="text-xs">{outletName(m.outlet)}{m.to ? " → " + outletName(m.to) : ""}</td>
                      <td className="pr-5 text-xs text-muted">{m.by || ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty icon="ti-arrows-exchange" title="No stock movements" text="Receipts, sales and adjustments for this product are logged here." />}
      </Card>
    </div>
  );
}

/* ================= sales & orders ================= */
export function SalesTab({ p, x, shop }: TabProps) {
  const custOf = (id: string) => shop.customers.find((c) => c.id === id);
  const ch = Object.entries(x.byChannel).sort((a, z) => z[1] - a[1]), chMax = Math.max(1, ...ch.map((c) => c[1])), chTotal = ch.reduce((s, c) => s + c[1], 0);
  const top = [...x.buyers.entries()].sort((a, z) => z[1].spend - a[1].spend).slice(0, 5);
  return (
    <div className="space-y-5">
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Orders" value={new Set(x.lines.map((l) => l.o.id)).size} tone="gold" icon="ti-shopping-cart" />
        <Metric label="Units sold" value={num(x.units)} tone="sage" icon="ti-package" />
        <Metric label="Revenue" value={money(x.revenue)} tone="sky" icon="ti-coins" />
        <Metric label="Buyers" value={x.buyers.size} tone="plum" icon="ti-users" />
      </dl>
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <Card icon="ti-receipt" title="Recent orders" aside={x.lines.length > 12 ? <RouteLink to={`${all_routes.orders}?q=${encodeURIComponent(p.name)}`}>Search in Orders</RouteLink> : undefined} className={FLUSH}>
            {x.lines.length ? (
              <div className="overflow-x-auto">
                <table className="tbl" style={{ minWidth: "44rem" }}>
                  <thead><tr><th className="pl-5">Order</th><th>Customer</th><th>Date</th><th className="num">Qty</th><th className="num">Line total</th><th className="pr-5">Status</th></tr></thead>
                  <tbody>
                    {x.lines.slice(0, 12).map(({ o, l }, i) => {
                      const c = custOf(o.customerId);
                      return (
                        <tr key={o.id + i}>
                          <td className="pl-5"><OrderLink id={o.id} /></td><td>{c ? <CustLink c={c} /> : "—"}</td><td><DateCell iso={o.createdAt} /></td>
                          <td className="num">{l.qty}</td><td className="num"><b>{money(l.qty * l.price)}</b></td><td className="pr-5"><OrderChip o={o} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <Empty icon="ti-shopping-cart-off" title="No orders yet" text="Orders containing this product will be listed here." />}
          </Card>
        </div>
        <div className="space-y-5">
          <Card icon="ti-affiliate" title="Units by channel">
            {ch.length ? (
              <ul className="space-y-3">
                {ch.map(([k, n], i) => (
                  <li key={k} className={`bar-row tone-${["gold", "sky", "sage"][i % 3]}`}><span className="font-semibold text-ink">{CHANNEL[k] || k}</span><span className="track"><span style={{ width: `${Math.round((n / chMax) * 100)}%` }} /></span><b className="tabular-nums text-ink">{n} · {Math.round((n / chTotal) * 100)}%</b></li>
                ))}
              </ul>
            ) : <p className="text-xs text-muted">No sales yet.</p>}
          </Card>
          <Card icon="ti-users" title="Top buyers">
            {top.length ? (
              <ul className="space-y-2">
                {top.map(([cid, r]) => {
                  const c = custOf(cid);
                  return c ? (
                    <li key={cid} className="li-row">
                      <CustAvatar c={c} size="2.4rem" />
                      <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink"><CustLink c={c} /></p><p className="text-[11px] text-muted">{plural(r.qty, "unit")} · {plural(r.orders, "order")}</p></div>
                      <b className="text-xs tabular-nums">{money(r.spend)}</b>
                    </li>
                  ) : null;
                })}
              </ul>
            ) : <p className="text-xs text-muted">Buyers appear after the first order.</p>}
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ================= reviews ================= */
export function ReviewsTab({ p, x }: TabProps) {
  const pending = x.reviews.filter((r) => r.status === "pending").length;
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="xl:col-span-2">
        <Card icon="ti-message-star" title="Reviews & feedback" aside={<RouteLink to={`${all_routes.productReviews}?product=${p.id}`}>{pending ? `Moderate · ${pending} new` : "Open Reviews"}</RouteLink>}>
          {x.reviews.length ? <div className="grid gap-3 lg:grid-cols-2">{x.reviews.map((r) => <ReviewCard key={r.id} r={r} />)}</div> : <NoReviews />}
        </Card>
      </div>
      <div className="space-y-5"><RatingCard x={x} /><WishCard x={x} /></div>
    </div>
  );
}

/* ================= activity ================= */
interface FeedEvent { type: string; label: string; note: string; at: string; href?: string }
export function ActivityTab({ p, x, shop }: TabProps) {
  const custOf = (id: string) => shop.customers.find((c) => c.id === id);
  const ev: FeedEvent[] = [
    { type: "created", label: "Product created", note: `${x.c ? x.c.name : "Catalog"}${x.b ? " · " + x.b.name : ""}`, at: p.createdAt },
    { type: "edited", label: "Last edited", note: "Details or price updated", at: p.updatedAt },
  ];
  x.moves.forEach((m) => ev.push({ type: m.type, label: `${(MOVE[m.type] || [0, m.type])[1]}: ${m.type === "transfer" ? num(m.qty) : (m.qty > 0 ? "+" : "−") + num(Math.abs(m.qty))} units`, note: `${outletName(m.outlet)}${m.to ? " → " + outletName(m.to) : ""}${m.note ? " · " + m.note : ""}`, at: m.t }));
  x.lines.forEach(({ o, l }) => { const c = custOf(o.customerId); ev.push({ type: "order", label: `Ordered ${l.qty} × ${money(l.price)}`, note: `#${o.id}${c ? " · " + c.name : ""}`, at: o.createdAt, href: `${all_routes.orderDetails}?id=${o.id}` }); });
  x.reviews.forEach((r) => ev.push({ type: "review", label: `${r.rating}★ review by ${r.name}`, note: r.title, at: r.date }));
  ev.sort((a, z) => new Date(z.at).getTime() - new Date(a.at).getTime());
  const list = ev.slice(0, 30);
  return (
    <Card icon="ti-timeline" title="Activity" aside={<span className="text-[11px] text-muted">{ev.length} events</span>}>
      <ol className="tl is-feed">
        {list.map((e, i, arr) => (
          <li key={i} className={i === arr.length - 1 ? "is-last" : ""}>
            <span className="tl-dot"><i className={`ti ${FEED_ICONS[e.type] || "ti-circle"}`} /></span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink">{e.href ? <Link to={e.href} className="hover:text-primary">{e.label}</Link> : e.label}</p>
              <p className="truncate text-[11px] text-muted">{e.note}</p>
              <p className="text-[10.5px] text-muted/80">{fmtDateTime(e.at)} · {ago(e.at)}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/* ================= details & SEO ================= */
export function DetailsTab({ p, x }: TabProps) {
  const plain = plainText(p.desc), title = p.seo?.title || `${p.name} | Dreams POS Store`, desc = p.seo?.desc || (plain.length > 155 ? plain.slice(0, 152).replace(/\s+\S*$/, "") + "…" : plain);
  const checks: [string, boolean][] = [
    ["A title of 30 to 65 characters", title.length >= 30 && title.length <= 65], ["A meta description of 70 to 160 characters", desc.length >= 70 && desc.length <= 160],
    ["A product photo", !!img(p.image)], ["At least 3 tags", (p.tags || []).length >= 3], ["A description with detail", plain.length >= 80], ["A brand", !!x.b],
  ];
  const score = Math.round((checks.filter((c) => c[1]).length / checks.length) * 100);
  const idRow = (v: string) => <span className="inline-flex items-center gap-1.5">{v}<CopyBtn text={v} /></span>;
  const channels: [keyof Product["channels"], string, string, string][] = [["pos", "POS counter", "ti-device-desktop", "Sold at the register"], ["online", "Online store", "ti-world", "Visible on the website"], ["market", "Marketplaces", "ti-building-store", "Listed on partner sites"]];
  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="space-y-5 xl:col-span-2">
        <Card icon="ti-brand-google" title="Search preview" aside={<RouteLink to={`${all_routes.addProduct}?id=${p.id}`}>Edit SEO</RouteLink>}>
          <div className="pd-serp">
            <p className="pd-serp-url"><span className="pd-fav">D</span>dreams.shop › products › {p.slug || ""}</p>
            <p className="pd-serp-title">{title}</p>
            <p className="pd-serp-desc">{desc || "Add a meta description so shoppers know what to expect."}</p>
          </div>
          <div className="mt-5 flex items-center gap-4">
            <div className="donut !size-[5.4rem]" style={{ "--conic": `conic-gradient(var(--color-primary) ${score * 3.6}deg, color-mix(in srgb, var(--muted) 18%, transparent) 0)` } as CSSProperties}>
              <div><b className="text-xl font-extrabold tabular-nums text-ink">{score}</b><span className="text-[10px] text-muted">SEO</span></div>
            </div>
            <ul className="min-w-0 flex-1 space-y-1.5 text-xs">
              {checks.map((c) => <li key={c[0]} className={`flex items-start gap-2 ${c[1] ? "text-ink" : "text-muted"}`}><i className={`ti ${c[1] ? "ti-circle-check text-emerald-600" : "ti-circle-dashed"} mt-0.5`} />{c[0]}</li>)}
            </ul>
          </div>
        </Card>
        <div className="grid gap-5 md:grid-cols-2">
          <Card icon="ti-id" title="Identifiers">
            <Dl rows={[["Product ID", idRow(p.id)], ["SKU", idRow(p.sku)], ["Barcode", p.barcode ? idRow(p.barcode) : "—"], ["URL slug", p.slug || "—"], ["Brand", x.b ? x.b.name : "—"], ["Category", x.c ? x.c.name : "—"], ["Sub category", x.s ? x.s.name : "—"]]} />
          </Card>
          <Card icon="ti-truck-delivery" title="Shipping & tax">
            <Dl rows={[["Weight", `${p.weight || 0} kg`], ["Dimensions", dimsText(p)], ["Volume", (p.dims || []).length ? `${num(p.dims.reduce((a, b) => a * b, 1) / 1000)} L` : "—"], ["Shipping class", p.shipClass || "standard"], ["Tax class", `GST ${x.rate}% (included)`], ["Created", fmtDateTime(p.createdAt)], ["Last edited", fmtDateTime(p.updatedAt)]]} />
          </Card>
        </div>
      </div>
      <div className="space-y-5">
        <Card icon="ti-broadcast" title="Where it sells">
          <ul className="space-y-2">
            {channels.map(([k, t, i, d]) => {
              const on = p.channels?.[k];
              return (
                <li key={k} className={`li-row ${on ? "" : "opacity-60"}`}>
                  <span className={`oc-ico tone-${on ? "sage" : "clay"}`}><i className={`ti ${i}`} /></span>
                  <div className="min-w-0 flex-1"><p className="text-xs font-bold text-ink">{t}</p><p className="text-[11px] text-muted">{d}</p></div>
                  <span className={`chip ${on ? "chip-up" : "chip-muted"}`}>{on ? "On" : "Off"}</span>
                </li>
              );
            })}
          </ul>
        </Card>
        <AboutCard p={p} x={x} html={sanitizeHtml(p.desc || "")} />
      </div>
    </div>
  );
}

