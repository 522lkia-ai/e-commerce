"use no memo";
/** Overview tab of Customer Details: trend, journey, recent orders, status split, loyalty, favourites, activity, wishlist, health, suggestions. */
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import Empty from "@/components/ui/Empty";
import Thumb from "@/components/ui/Thumb";
import Chip2 from "@/components/ui/Chip";
import { DefList, Metric } from "@/components/shop";
import { all_routes } from "@/routes/all_routes";
import { allProducts, brand as brandOf, cat as catOf, db as cdb } from "@/core/data/catalog";
import { addressLine, type Customer } from "@/core/data/shop";
import { ago, fmtDate, money, moneyShort, num, pct } from "@/utils/format";
import { RANGES, STATUS_LOOK, TIER_PERKS, eventsOf, trendOf, type Insights, type Range } from "./insights";
import { Card, CopyBtn, Feed, FeedCard, OrderTable, flush, link } from "./panels";

export interface Handlers { offer: () => void; addNote: () => void; tab: (t: string) => void; range: (r: Range) => void; rangeNow: Range }
type P = { c: Customer; x: Insights; h: Handlers; range?: Range };
const btnS = "btn-soft !px-2.5 !py-1.5 text-[11px]";
const newOrder = (c: Customer) => `${all_routes.orders}?new=1&customer=${c.id}`;
const asLink = (label: string, on: () => void) => <button type="button" className={link} onClick={on}>{label}</button>;

/* ---- spending & orders: weeks, months or all time; paid, awaiting and cancelled amounts stacked in each bar ---- */
export function TrendCard({ c, x, range, h }: P & { range: Range }) {
  const tr = trendOf(c, x, range), unit = range === "w8" ? "week" : "month", noOrders = x.orders.length === 0;
  const max = Math.max(1, ...tr.spans.map((b) => b.paid + b.open + b.lost)), best = tr.spans.reduce((m, b) => (b.paid > m.paid ? b : m), tr.spans[0]);
  const ghost = [34, 52, 41, 68, 55, 76, 48, 63, 58, 72, 44, 66];
  return (
    <Card icon="ti-chart-bar" title="Spending & orders" aside={
      <div className="seg no-print" role="group" aria-label="Chart range">
        {RANGES.map((r) => <button key={r[0]} type="button" className={r[0] === range ? "is-active" : ""} aria-pressed={r[0] === range} onClick={() => h.range(r[0])}>{r[1]}</button>)}
      </div>
    }>
      <div className="tr-wrap">
        <div className="tr-plot">
          {tr.spans.map((b, i) => {
            const tot = b.paid + b.open + b.lost;
            const seg = (v: number, cls: string) => (v ? <span className={cls} style={{ height: `${((v / tot) * 100).toFixed(1)}%` }} /> : null);
            const ratio = noOrders ? ghost[i % ghost.length] / 100 : tot ? Math.max(0.07, tot / max) : 0.02;
            const tip = tot ? `${b.label}: ${b.n} order${b.n > 1 ? "s" : ""} · paid ${money(b.paid)}${b.open ? " · awaiting " + money(b.open) : ""}${b.lost ? " · cancelled or returned " + money(b.lost) : ""}` : `${b.label}: no orders`;
            return (
              <div key={i} className={`tr-col${tot ? "" : " is-empty"}${noOrders ? " is-ghost" : ""}`} title={tip}>
                <small>{tot ? moneyShort(tot) : ""}</small>
                <div className="tr-bar" style={{ height: `calc((100% - 1.35rem) * ${ratio.toFixed(3)})` }}>{noOrders ? null : <>{seg(b.paid, "tr-paid")}{seg(b.open, "tr-open")}{seg(b.lost, "tr-lost")}</>}</div>
              </div>
            );
          })}
        </div>
        <div className="tr-axis">{tr.spans.map((b, i) => <span key={i}>{b.label}</span>)}</div>
        {noOrders ? (
          <div className="tr-note"><div className="tr-note-box">
            <span className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-xl text-primary"><i className="ti ti-chart-line" /></span>
            <p className="mt-2.5 text-sm font-bold text-ink">No orders yet</p>
            <p className="mt-0.5 max-w-[15rem] text-[11px] leading-snug text-muted">Spending will chart here after {c.name.split(" ")[0]}'s first order.</p>
            <Link to={newOrder(c)} className="btn-primary mt-3 !rounded-xl !px-3.5 !py-2 text-xs"><i className="ti ti-shopping-cart-plus" />Create first order</Link>
          </div></div>
        ) : !tr.total ? <div className="tr-note"><p className="rounded-full bg-surface/90 px-3 py-1.5 text-[11px] font-semibold text-muted shadow-sm">No orders in this period</p></div> : null}
      </div>
      {!noOrders && <p className="tr-legend"><span><i className="tr-paid" />Paid</span>{tr.open ? <span><i className="tr-open" />Awaiting payment or acceptance</span> : null}{tr.lost ? <span><i className="tr-lost" />Cancelled or returned</span> : null}</p>}
      <dl className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Metric label="Paid" value={money(tr.paid)} tone="sage" icon="ti-circle-check" /><Metric label="Orders placed" value={tr.n} tone="gold" icon="ti-shopping-cart" />
        <Metric label="Awaiting" value={money(tr.open)} tone="sky" icon="ti-hourglass" /><Metric label={"Best " + unit} value={best && best.paid ? money(best.paid) : "—"} tone="plum" icon="ti-trophy" />
      </dl>
    </Card>
  );
}

/* ---- journey: the milestones from joining to a loyal customer ---- */
export function JourneyCard({ c, x }: P) {
  const asc = x.orders.slice().sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  const firstO = asc[0], secondO = asc[1], delivered = asc.find((o) => o.status === "delivered"), review = x.fb.slice().sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0], nt = x.tier.next;
  const steps: [string, string, string, boolean][] = [
    ["ti-user-plus", "Joined", fmtDate(c.joinedAt), true],
    ["ti-shopping-cart-plus", "First order", firstO ? fmtDate(firstO.createdAt) : "Not yet", !!firstO],
    ["ti-package", "First delivery", delivered ? fmtDate(delivered.deliveredAt || delivered.createdAt) : firstO ? "On its way" : "Not yet", !!delivered],
    ["ti-repeat", "Repeat buyer", secondO ? fmtDate(secondO.createdAt) : "2nd order to go", !!secondO],
    ["ti-message-star", "First review", review ? fmtDate(review.date) : "Not yet", !!review],
    [nt ? x.tier.cur[3] : "ti-diamond", nt ? "Reach " + nt[0] : "Platinum", nt ? money(x.tier.left) + " to go" : "Top tier reached", !nt],
  ];
  const last = steps.reduce((m, s, i) => (s[3] ? i : m), 0), done = steps.filter((s) => s[3]).length;
  return (
    <Card icon="ti-route" title="Customer journey" aside={<span className="text-[11px] text-muted"><b className="text-ink">{done}</b> of {steps.length} milestones</span>}>
      <ol className="jr" style={{ "--jr": `${((last / (steps.length - 1)) * 100).toFixed(1)}%` } as CSSProperties}>
        {steps.map((s, i) => <li key={i} className={`jr-step${s[3] ? " is-done" : ""}`}><span className="jr-dot"><i className={`ti ${s[0]}`} /></span><b>{s[1]}</b><small>{s[2]}</small></li>)}
      </ol>
    </Card>
  );
}

const MixRow = ({ k, max, total }: { k: { name: string; icon: string; tone: string; spend: number }; max: number; total: number }) => (
  <li className={`bar-row tone-${k.tone}`}>
    <span className="flex items-center gap-1.5 truncate font-semibold text-ink"><i className={`ti ${k.icon}`} style={{ color: "var(--tone)" }} />{k.name}</span>
    <span className="track"><span style={{ width: `${Math.round((k.spend / max) * 100)}%` }} /></span>
    <b className="tabular-nums text-ink">{pct(k.spend, total)}%</b>
  </li>
);

export function Overview({ c, x, h }: P) {
  const first = c.name.split(" ")[0], bought = new Set(x.orders.flatMap((o) => o.items.map((l) => l.productId)));
  const prods = allProducts();

  /* favourites / what they buy, or store-wide fallbacks */
  const favs = x.favourites.slice(0, 4).map((p, i) => (
    <li key={p.productId} className="li-row"><Thumb image={p.image} icon={p.icon} tone={p.tone} size="2.6rem" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{p.name}</p><p className="text-[11px] text-muted">{p.qty} bought · {money(p.spend)}</p></div><span className={`tp-rank ${i < 3 ? "rank-" + (i + 1) : ""} !static !size-6`}>{i + 1}</span></li>
  ));
  const catMax = Math.max(1, ...x.catMix.map((k) => k.spend)), catTotal = x.catMix.reduce((s, k) => s + k.spend, 0);
  const brandSpend = new Map<string, number>();
  x.favourites.forEach((p) => { const cp = cdb.products.find((z) => z.id === p.productId), b = cp && cp.brandId ? brandOf(cp.brandId) : null; if (b) brandSpend.set(b.name, (brandSpend.get(b.name) || 0) + p.spend); });
  const brands = [...brandSpend.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const popular = prods.filter((p) => p.status === "active" && !bought.has(p.id)).sort((a, b) => b.sold - a.sold).slice(0, 4);
  const storeCats = new Map<string, { name: string; icon: string; tone: string; spend: number }>();
  prods.forEach((p) => { const k = catOf(p.catId); if (!k) return; const e = storeCats.get(k.id) || { name: k.name, icon: k.icon, tone: k.tone, spend: 0 }; e.spend += (p.sold || 0) * p.price; storeCats.set(k.id, e); });
  const storeMix = [...storeCats.values()].sort((a, b) => b.spend - a.spend).slice(0, 5), storeMax = Math.max(1, ...storeMix.map((k) => k.spend)), storeTotal = [...storeCats.values()].reduce((s, k) => s + k.spend, 0);

  const favCard = x.favourites.length
    ? <Card icon="ti-star" title="Favourite products"><ul className="space-y-2">{favs}</ul></Card>
    : (
      <Card icon="ti-sparkles" title={`Suggested for ${first}`} aside={<Link to={newOrder(c)} className={link}>Create order</Link>}>
        <ul className="space-y-2">{popular.map((p) => <li key={p.id} className="li-row"><Thumb image={p.image} icon={p.icon} tone={p.tone} /><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{p.name}</p><p className="text-[11px] text-muted">{money(p.price)} · {num(p.sold)} sold / month</p></div><Chip2 status={p.state} /></li>)}</ul>
      </Card>
    );
  const mixCard = x.catMix.length
    ? (
      <Card icon="ti-category" title="What they buy">
        <ul className="space-y-3">{x.catMix.slice(0, 5).map((k) => <MixRow key={k.name} k={k} max={catMax} total={catTotal} />)}</ul>
        {brands.length > 0 && <div className="mt-5 border-t border-line pt-4"><p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted">Brands they pick</p><div className="mt-2 flex flex-wrap gap-1.5">{brands.map(([n, v]) => <span key={n} className="tag">{n} · {moneyShort(v)}</span>)}</div></div>}
      </Card>
    )
    : (
      <Card icon="ti-category" title="Popular in the store">
        <ul className="space-y-3">{storeMix.map((k) => <MixRow key={k.name} k={k} max={storeMax} total={storeTotal} />)}</ul>
        <p className="mt-4 rounded-xl bg-surface-2 p-3 text-[11px] leading-relaxed text-muted">{first} has no accepted orders yet, so this shows what the whole store sells. Their own mix appears after the first order.</p>
      </Card>
    );

  /* order status split */
  const byStatus = new Map<string, { n: number; v: number }>();
  x.orders.forEach((o) => { const e = byStatus.get(o.status) || { n: 0, v: 0 }; e.n++; e.v += o.total; byStatus.set(o.status, e); });
  const delivered = byStatus.get("delivered")?.n || 0, cancelled = byStatus.get("cancelled")?.n || 0, returned = byStatus.get("returned")?.n || 0, decided = x.orders.length - cancelled;
  const stRows = [...byStatus.entries()].sort((a, b) => b[1].n - a[1].n), stTop = stRows.length ? stRows[0][1].n : 1, tone = (k: string) => (STATUS_LOOK[k] || ["", "sky"])[1];
  const statusCard = (
    <Card icon="ti-chart-donut" title="Order status" aside={<span className="text-[11px] text-muted">{x.orders.length} order{x.orders.length === 1 ? "" : "s"}</span>}>
      {x.orders.length ? (
        <>
          <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label="Orders by status">{stRows.map(([k, e]) => <span key={k} className={`tone-${tone(k)}`} style={{ width: `${(e.n / x.orders.length) * 100}%`, background: "var(--tone)" }} />)}</div>
          <ul className="mt-4 space-y-2.5">
            {stRows.map(([k, e]) => (
              <li key={k} className={`bar-row tone-${tone(k)}`}>
                <span className="flex items-center gap-1.5 truncate font-semibold text-ink"><span className="size-2 shrink-0 rounded-full" style={{ background: "var(--tone)" }} />{(STATUS_LOOK[k] || [k])[0]}</span>
                <span className="track"><span style={{ width: `${Math.round((e.n / stTop) * 100)}%` }} /></span>
                <b className="tabular-nums text-ink">{e.n} · {moneyShort(e.v)}</b>
              </li>
            ))}
          </ul>
          <dl className="mt-5 grid grid-cols-3 gap-2.5"><Metric label="Fulfilled" value={decided ? pct(delivered, decided) + "%" : "—"} tone="sage" icon="ti-circle-check" /><Metric label="Cancelled" value={cancelled} tone="clay" icon="ti-circle-x" /><Metric label="Returned" value={returned} tone="gold" icon="ti-arrow-back-up" /></dl>
        </>
      ) : <p className="text-xs text-muted">No orders yet.</p>}
    </Card>
  );

  /* getting started (customers with no orders) */
  const todo: [string, string, boolean, ReactNode][] = [
    ["ti-mail-check", "Contact details saved", !!(c.email && c.phone), null],
    ["ti-ticket", "Send a welcome offer", (c.offers || []).length > 0, <button type="button" className={btnS} onClick={h.offer}>Send</button>],
    ["ti-notes", "Add a note about them", c.notes.length > 0, <button type="button" className={btnS} onClick={h.addNote}>Add</button>],
    ["ti-heart", "Start a wishlist", x.wish.length > 0, null],
    ["ti-shopping-cart-plus", "Place the first order", false, <Link to={newOrder(c)} className={btnS}>Create</Link>],
  ];
  const startCard = (
    <Card icon="ti-rocket" title="Getting started" aside={<span className="text-[11px] text-muted"><b className="text-ink">{todo.filter((s) => s[2]).length}</b> of {todo.length} done</span>}>
      <ul className="space-y-2">
        {todo.map((s, i) => (
          <li key={i} className="li-row">
            <span className={`grid size-8 shrink-0 place-items-center rounded-full ${s[2] ? "bg-emerald-500/15 text-emerald-600" : "bg-surface-2 text-muted"}`}><i className={`ti ${s[2] ? "ti-check" : s[0]}`} /></span>
            <p className={`min-w-0 flex-1 text-xs font-bold ${s[2] ? "text-muted line-through" : "text-ink"}`}>{s[1]}</p>
            {s[2] ? null : s[3]}
          </li>
        ))}
      </ul>
    </Card>
  );

  /* loyalty and rewards */
  const perks = TIER_PERKS[x.tier.cur[0]] || [], nextPerks = x.tier.next ? (TIER_PERKS[x.tier.next[0]] || []).filter((p) => !perks.includes(p)) : [];
  const loyaltyCard = (
    <Card icon="ti-gift" title="Loyalty & rewards">
      <div className="flex items-end justify-between gap-3">
        <div><p className="text-3xl font-extrabold leading-none tabular-nums text-ink">{num(c.points)}</p><p className="mt-1 text-[11px] text-muted">reward points · worth {money(c.points / 4)}</p></div>
        <span className={`cd-tier is-${x.tier.cur[2]}`}><i className={`ti ${x.tier.cur[3]}`} />{x.tier.cur[0]}</span>
      </div>
      <div className="mt-4">
        <div className="cd-meter" role="img" aria-label={`${x.tier.pct}% of the way to the next tier`}><span style={{ width: `${x.tier.pct}%` }} /></div>
        <p className="mt-1.5 text-[11px] text-muted">{x.tier.next ? <>{money(x.tier.left)} more to reach <b className="text-ink">{x.tier.next[0]}</b></> : "Top tier reached"}</p>
      </div>
      <ul className="mt-4 space-y-2 text-xs">
        {perks.map((p) => <li key={p} className="flex items-center gap-2 text-ink"><i className="ti ti-circle-check text-emerald-600" />{p}</li>)}
        {nextPerks.slice(0, 2).map((p) => <li key={p} className="flex items-center gap-2 text-muted"><i className="ti ti-lock" />{p}<span className="text-[10px]">at {x.tier.next![0]}</span></li>)}
      </ul>
    </Card>
  );

  /* recent activity + wishlist */
  const ev = eventsOf(c, x).slice(0, x.wish.length ? 6 : 5);
  const recent30 = x.recent30;
  const lastOrder = x.orders.reduce<(typeof x.orders)[number] | null>((m, o) => (!m || o.createdAt > m.createdAt ? o : m), null);
  const recentCard = (
    <Card icon="ti-timeline" title="Recent activity" cls="flex flex-col" aside={asLink("View all", () => h.tab("activity"))}>
      <div className="flex flex-1 flex-col">
        <Feed events={ev} />
        <dl className="mt-auto grid grid-cols-3 gap-2 pt-4"><Metric label="Last order" value={lastOrder ? ago(lastOrder.createdAt) : "—"} tone="sky" icon="ti-clock" /><Metric label="Orders · 30d" value={recent30} tone="gold" icon="ti-shopping-cart" /><Metric label="Reviews" value={x.fb.length} tone="plum" icon="ti-message-star" /></dl>
      </div>
    </Card>
  );
  const wishIds = new Set(x.wish.map((p) => p.id)), wishCats = new Set(x.wish.map((p) => p.catId));
  const wishOff = (p: { compare: number | null; price: number }) => (p.compare && p.compare > p.price ? Math.round((1 - p.price / p.compare) * 100) : 0);
  const picks = prods.filter((p) => p.status === "active" && !wishIds.has(p.id) && !bought.has(p.id))
    .sort((a, b) => (Number(wishCats.has(b.catId)) - Number(wishCats.has(a.catId))) || b.sold - a.sold).slice(0, Math.max(0, 4 - x.wish.length));
  const wishIn = x.wish.filter((p) => p.state !== "out").length, wishSale = x.wish.filter((p) => wishOff(p)).length;
  const wishCard = (
    <Card icon="ti-heart" title="Wishlist" cls="flex flex-col" aside={x.wish.length ? asLink(`All ${x.wish.length}`, () => h.tab("wishlist")) : undefined}>
      {x.wish.length ? (
        <div className="flex flex-1 flex-col">
          <dl className="grid grid-cols-3 gap-2"><Metric label="Saved value" value={moneyShort(x.wish.reduce((s, p) => s + p.price, 0))} tone="gold" icon="ti-heart" /><Metric label="In stock" value={`${wishIn}/${x.wish.length}`} tone="sage" icon="ti-package" /><Metric label="On sale" value={wishSale} tone="clay" icon="ti-discount-2" /></dl>
          <ul className="mt-3 space-y-2">
            {x.wish.slice(0, 4).map((p) => (
              <li key={p.id}>
                <Link to={`${all_routes.productDetails}?id=${p.id}`} className={`li-row tone-${p.tone}`}>
                  <Thumb image={p.image} icon={p.icon} tone={p.tone} />
                  <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{p.name}</p><p className="text-[11px] text-muted"><b className="font-semibold text-ink">{money(p.price)}</b>{wishOff(p) ? <> <s>{money(p.compare)}</s> <span className="font-bold text-emerald-600">-{wishOff(p)}%</span></> : null}</p></div>
                  <Chip2 status={p.state} />
                </Link>
              </li>
            ))}
          </ul>
          {picks.length > 0 && (
            <>
              <p className="mt-4 text-[10.5px] font-semibold uppercase tracking-wider text-muted">Pairs well with {first}'s list</p>
              <ul className="mt-2 space-y-2">
                {picks.map((p) => (
                  <li key={p.id}>
                    <Link to={`${all_routes.productDetails}?id=${p.id}`} className={`li-row tone-${p.tone}`}>
                      <Thumb image={p.image} icon={p.icon} tone={p.tone} />
                      <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{p.name}</p><p className="text-[11px] text-muted">{money(p.price)} · {wishCats.has(p.catId) ? "same category" : "popular now"}</p></div>
                      <i className="ti ti-arrow-up-right text-muted" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-auto pt-4">
            <div className="row-tint tone-clay flex items-center gap-3 p-3">
              <span className="oc-ico tone-clay"><i className="ti ti-ticket" /></span>
              <p className="min-w-0 flex-1 text-[11px] leading-snug text-muted"><b className="block text-xs text-ink">Nudge with an offer</b>A coupon on saved items often turns them into an order.</p>
              <button type="button" className={btnS} onClick={h.offer}>Send</button>
            </div>
          </div>
        </div>
      ) : <Empty icon="ti-heart-off" title="Nothing saved yet" text="Products this customer saves will show up here. An offer is a good nudge." action={<button type="button" className="btn-soft" onClick={h.offer}><i className="ti ti-ticket" />Send an offer</button>} />}
    </Card>
  );

  /* right column */
  const def = c.addresses.find((a) => a.isDefault) || c.addresses[0];
  const addrCard = (
    <Card icon="ti-map-pin" title="Saved addresses" aside={asLink("Manage", () => h.tab("addresses"))}>
      {def ? <><div className="addr"><b>{def.label} <span className="chip chip-up ml-1">Default</span></b>{addressLine(def)}</div>{c.addresses.length > 1 && <p className="mt-2.5 text-[11px] text-muted">+ {c.addresses.length - 1} more saved</p>}</> : <p className="text-xs text-muted">No addresses saved.</p>}
    </Card>
  );
  const notesCard = (
    <Card icon="ti-notes" title="Latest notes" aside={<button type="button" className="btn-soft" onClick={h.addNote}><i className="ti ti-plus" />Add note</button>}>
      {c.notes.length ? (
        <ul className="space-y-2.5">
          {c.notes.slice(0, 2).map((n, i) => <li key={i} className="li-row items-start"><span className="oc-ico tone-gold"><i className="ti ti-quote" /></span><div className="min-w-0 flex-1"><p className="line-clamp-3 text-xs text-ink">{n.text}</p><p className="mt-1 text-[11px] text-muted">{n.by} · {ago(n.at)}</p></div></li>)}
        </ul>
      ) : <p className="text-xs text-muted">No notes yet. Only your team can see notes.</p>}
    </Card>
  );

  /* suggested actions: [icon, tone, title, text, target ("offer" | tab | ""), button] */
  const actions: [string, string, string, string, string, string][] = [];
  if (x.days > 45 && x.orders.length) actions.push(["ti-heart-handshake", "tone-clay", "Win them back", `No order for ${Math.round(x.days)} days. A coupon often brings lapsed customers back.`, "offer", "Send offer"]);
  if (x.bday !== null && x.bday <= 21) actions.push(["ti-cake", "tone-plum", x.bday === 0 ? "Birthday today" : `Birthday in ${x.bday} days`, "A small gift or discount lands well around birthdays.", "offer", "Send offer"]);
  if (x.tier.next && x.tier.left < 6000) actions.push(["ti-trophy", "tone-gold", `Close to ${x.tier.next[0]}`, `Only ${money(x.tier.left)} more unlocks ${x.tier.next[0]} benefits.`, "offer", "Nudge"]);
  const inStock = x.wish.filter((p) => p.state === "ok").length;
  if (inStock) actions.push(["ti-heart", "tone-sky", "Wishlist items in stock", `${inStock} saved product${inStock > 1 ? "s are" : " is"} available now.`, "wishlist", "View"]);
  const overdue = x.invoices.find((i) => i.status === "overdue" || i.status === "unpaid");
  if (overdue) actions.push(["ti-file-invoice", "tone-clay", "Invoice needs follow-up", `${overdue.id} for ${money(overdue.amount)} is ${overdue.status}.`, "payments", "Review"]);
  if (!c.marketing.email && !c.marketing.sms) actions.push(["ti-bell-off", "tone-sky", "No marketing consent", "Ask for email or SMS permission at the next checkout.", "notes", "Add note"]);
  if (!actions.length) actions.push(["ti-sparkles", "tone-sage", "All good", "This customer is engaged. Keep the service great.", "", ""]);

  return (
    <div className="grid gap-5 xl:grid-cols-3">
      <div className="space-y-5 xl:col-span-2">
        {x.orders.length > 0 && <TrendCard c={c} x={x} h={h} range={h.rangeNow} />}
        <JourneyCard c={c} x={x} h={h} />
        {x.orders.length > 0 && <Card icon="ti-receipt" title="Recent orders" cls={flush} aside={x.orders.length > 4 ? asLink(`View all ${x.orders.length}`, () => h.tab("orders")) : undefined}><OrderTable list={x.orders.slice(0, 4)} /></Card>}
        <div className="grid gap-5 md:grid-cols-2">{x.orders.length ? statusCard : startCard}{loyaltyCard}</div>
        <div className="grid gap-5 md:grid-cols-2">{favCard}{mixCard}</div>
        <div className="grid gap-5 md:grid-cols-2">{recentCard}{wishCard}</div>
      </div>
      <div className="space-y-5">
        <Card icon="ti-heartbeat" title="Customer health">
          <div className="flex items-center gap-4">
            <div className="donut !size-[6.2rem]" style={{ "--conic": `conic-gradient(var(--color-primary) ${x.score * 3.6}deg, color-mix(in srgb, var(--muted) 18%, transparent) 0)` } as CSSProperties}><div><b className="text-2xl font-extrabold tabular-nums text-ink">{x.score}</b><span className="text-[10px] text-muted">of 100</span></div></div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between text-xs"><span className="text-muted">Segment</span><span className={`chip ${x.health[1]}`}>{x.health[0]}</span></div>
              <div className="flex items-center justify-between text-xs"><span className="text-muted">Churn risk</span><span className={`chip ${x.churn[1]}`}>{x.churn[0]}</span></div>
              <div className="flex items-center justify-between text-xs"><span className="text-muted">Satisfaction</span><b className="text-ink">{x.fbAvg ? x.fbAvg.toFixed(1) + " ★" : "—"}</b></div>
            </div>
          </div>
        </Card>
        <Card icon="ti-bulb" title="Suggested actions">
          <ul className="space-y-2.5">
            {actions.map((a, i) => (
              <li key={i} className={`cd-nba ${a[1]}`}>
                <span className="cd-nba-ico"><i className={`ti ${a[0]}`} /></span>
                <div className="min-w-0 flex-1"><p className="text-xs font-bold text-ink">{a[2]}</p><p className="text-[11px] leading-snug text-muted">{a[3]}</p></div>
                {a[4] && <button type="button" className={btnS} onClick={() => (a[4] === "offer" ? h.offer() : h.tab(a[4]))}>{a[5]}</button>}
              </li>
            ))}
          </ul>
        </Card>
        <Card icon="ti-id" title="Contact & details">
          <DefList rows={[
            ["Email", <span key="e" className="inline-flex items-center gap-1.5">{c.email}<CopyBtn text={c.email} /></span>],
            ["Phone", <span key="p" className="inline-flex items-center gap-1.5">{c.phone}<CopyBtn text={c.phone} /></span>],
            ["Location", c.city + ", " + c.state],
            ["Birthday", c.dob ? <>{fmtDate(c.dob)}{x.bday !== null && x.bday <= 30 && <> <span className="chip chip-gold">in {x.bday}d</span></>}</> : "—"],
            ["Source", c.source], ["Customer ID", c.id],
          ]} />
        </Card>
        {addrCard}
        {notesCard}
        {x.fb.length > 0 && <Card icon="ti-message-star" title="Latest feedback" aside={asLink(`All ${x.fb.length}`, () => h.tab("reviews"))}><div className="space-y-3">{x.fb.slice(0, 2).map((f) => <FeedCard key={f.id} f={f} />)}</div></Card>}
      </div>
    </div>
  );
}


