import { db, product as getProduct, type Product } from "@/core/data/catalog";
import { pct, plural } from "@/utils/format";
import Stars from "@/components/ui/Stars";
import Thumb from "@/components/ui/Thumb";

interface Props {
  rating: string;
  onRate: (r: string) => void;
  onProduct: (id: string) => void;
  onCritical: () => void;
}

export default function Aside({ rating, onRate, onProduct, onCritical }: Props) {
  "use no memo"; // reads the mutable catalog store during render
  const live = db.reviews.filter((r) => r.status !== "rejected"), total = live.length || 1;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: live.filter((r) => r.rating === s).length }));
  const avg = live.length ? live.reduce((s, r) => s + r.rating, 0) / live.length : 0;
  const pos = live.filter((r) => r.rating >= 4).length, neu = live.filter((r) => r.rating === 3).length, neg = live.filter((r) => r.rating <= 2).length;
  const byProd: Record<string, { n: number; sum: number; pending: number }> = {};
  db.reviews.forEach((r) => {
    const b = (byProd[r.productId] = byProd[r.productId] || { n: 0, sum: 0, pending: 0 });
    b.n++; b.sum += r.rating; if (r.status === "pending") b.pending++;
  });
  const ranked = Object.entries(byProd).map(([id, v]) => ({ p: getProduct(id) as Product | undefined, ...v })).filter((x): x is typeof x & { p: Product } => !!x.p).sort((a, b) => b.n - a.n).slice(0, 5);
  const needsReply = db.reviews.filter((r) => r.status === "approved" && !r.reply && r.rating <= 3).length;
  return (
    <>
      <section className="oc rise rise-1 p-5" aria-labelledby="as-rate">
        <div className="oc-head"><h2 id="as-rate" className="oc-title">Rating breakdown</h2><span className="chip chip-muted">{live.length} reviews</span></div>
        <div className="mt-4 flex items-center gap-4">
          <div><p className="text-4xl font-extrabold tracking-tight tabular-nums text-ink">{avg.toFixed(1)}</p><Stars rating={avg} /></div>
          <div className="min-w-0 flex-1 text-[11px] text-muted">
            <p><b className="text-ink">{pct(pos, total)}%</b> would recommend</p>
            <div className="mt-2 flex h-2 overflow-hidden rounded-full" role="img" aria-label={`${pos} positive, ${neu} neutral, ${neg} negative`}>
              <span style={{ width: `${(pos / total) * 100}%`, background: "#4f9a6a" }} /><span style={{ width: `${(neu / total) * 100}%`, background: "#e0a030" }} /><span style={{ width: `${(neg / total) * 100}%`, background: "#d0643f" }} />
            </div>
            <p className="mt-1.5 flex justify-between"><span>{pos} positive</span><span>{neu} neutral</span><span>{neg} negative</span></p>
          </div>
        </div>
        <ul className="mt-4 space-y-1.5">
          {dist.map((d) => (
            <li key={d.s}>
              <button type="button" className={`flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-xs transition hover:bg-surface-2 ${rating === String(d.s) ? "bg-surface-2 ring-1 ring-primary/40" : ""}`} aria-pressed={rating === String(d.s)} onClick={() => onRate(String(d.s))}>
                <span className="w-7 font-semibold tabular-nums text-ink">{d.s} ★</span>
                <span className="track flex-1"><span style={{ width: `${(d.n / total) * 100}%`, background: "#e0a030" }} /></span>
                <span className="w-6 text-right tabular-nums text-muted">{d.n}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="oc rise rise-2 p-5" aria-labelledby="as-prod">
        <div className="oc-head"><div><h2 id="as-prod" className="oc-title">Most reviewed</h2><p className="text-[11px] text-muted">Click to see just that product</p></div></div>
        <ul className="mt-4 space-y-2">
          {ranked.map((x) => (
            <li key={x.p.id}>
              <button type="button" className={`li-row tone-${x.p.tone}`} onClick={() => onProduct(x.p.id)}>
                <Thumb image={x.p.image} tone={x.p.tone} icon={x.p.icon} size="2.4rem" />
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{x.p.name}</p><p className="text-[11px] text-muted">{plural(x.n, "review")} · {(x.sum / x.n).toFixed(1)} ★</p></div>
                {x.pending > 0 && <span className="chip chip-gold">{x.pending} new</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section className="oc rise rise-2 p-5">
        <p className="flex items-center gap-2 text-xs font-bold text-ink"><span className="oc-ico tone-clay !size-8 !text-sm"><i className="ti ti-message-reply" /></span>Reply to critical reviews</p>
        <p className="mt-3 text-xs leading-relaxed text-muted">
          {needsReply
            ? <><b className="text-ink">{plural(needsReply, "review")}</b> rated 3 stars or less {needsReply === 1 ? "has" : "have"} no reply. A quick, human answer turns many unhappy shoppers into repeat customers.</>
            : "Every critical review has a reply. Nicely done."}
        </p>
        {needsReply > 0 && <button type="button" className="btn-primary mt-3 w-full !rounded-xl !py-2.5" onClick={onCritical}><i className="ti ti-filter" />Show them</button>}
      </section>
    </>
  );
}
