import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { num, pct } from "@/utils/format";
import type { CatRow } from "./model";

const PALETTE = ["#c98a1b", "#4f9a6a", "#4f86b5", "#d0643f", "#8a5fb0", "#e0a030", "#2f6694", "#a8342a", "#6fd39a", "#94a3b8"];

interface Issue { icon: string; tone: string; name: string; text: string; id: string; act: string; href?: string }

/** Catalog structure donut, "needs attention" list and tip. */
export default function CategoryAside({ rows, onEdit }: { rows: CatRow[]; onEdit: (id: string) => void }) {
  const all = rows.filter((r) => r.products).sort((a, b) => b.products - a.products);
  const total = all.reduce((s, r) => s + r.products, 0) || 1;
  const top = all.slice(0, 6), other = all.slice(6).reduce((s, r) => s + r.products, 0);
  const segs = top.map((r, i) => ({ label: r.c.name, n: r.products, color: PALETTE[i] }));
  if (other) segs.push({ label: "Other", n: other, color: PALETTE[9] });
  const conic = segs.map((s, i) => {
    const from = (segs.slice(0, i).reduce((t, x) => t + x.n, 0) / total) * 100;
    return `${s.color} ${from}% ${from + (s.n / total) * 100}%`;
  }).join(", ");
  const issues: Issue[] = [];
  rows.forEach((r) => {
    if (!r.products) issues.push({ icon: "ti-package-off", tone: "clay", name: r.c.name, text: "has no products yet", id: r.c.id, act: "Add products", href: `${all_routes.addProduct}?category=${r.c.id}` });
    if (r.c.status !== "active") issues.push({ icon: "ti-eye-off", tone: "gold", name: r.c.name, text: "is hidden from the store", id: r.c.id, act: "Review" });
    if (!r.c.desc) issues.push({ icon: "ti-file-description", tone: "sky", name: r.c.name, text: "has no description", id: r.c.id, act: "Edit" });
  });
  return (
    <aside className="min-w-0 space-y-5" aria-label="Category insights">
      <section className="oc rise rise-1 p-5" aria-labelledby="as-donut">
        <div className="oc-head"><div><h2 id="as-donut" className="oc-title">Catalog structure</h2><p className="text-[11px] text-muted">Share of products by category</p></div></div>
        <div className="mt-5 flex justify-center">
          <div className="donut" style={{ "--size": "9.5rem", "--conic": `conic-gradient(${conic || "var(--line) 0 100%"})` } as React.CSSProperties} role="img" aria-label="Products by category">
            <div><b className="text-2xl font-extrabold text-ink">{num(total)}</b><span className="text-[10px] text-muted">products</span></div>
          </div>
        </div>
        <ul className="mt-5 space-y-1.5 text-xs">
          {segs.map((s) => (
            <li key={s.label} className="flex items-center gap-2.5"><span className="size-2.5 rounded-full" style={{ background: s.color }} /><span className="flex-1 truncate text-muted">{s.label}</span><b className="tabular-nums text-ink">{s.n}</b><span className="w-9 text-right tabular-nums text-muted">{pct(s.n, total)}%</span></li>
          ))}
        </ul>
      </section>
      <section className="oc rise rise-2 p-5" aria-labelledby="as-attn">
        <div className="oc-head"><h2 id="as-attn" className="oc-title">Needs attention</h2><span className={`chip ${issues.length ? "chip-gold" : "chip-up"}`}>{issues.length ? `${issues.length} items` : "All good"}</span></div>
        <ul className="mt-4 space-y-2">
          {issues.length ? issues.slice(0, 6).map((i) => (
            <li key={i.id + i.act} className={`row-tint tone-${i.tone} flex items-center gap-3 px-3 py-2.5`}>
              <span className="oc-ico !size-8 !text-sm"><i className={`ti ${i.icon}`} /></span>
              <p className="min-w-0 flex-1 text-[11.5px] leading-snug text-ink"><b>{i.name}</b> {i.text}</p>
              {i.href ? <Link to={i.href} className="chip chip-gold chip-btn">{i.act}</Link> : <button type="button" className="chip chip-gold chip-btn" onClick={() => onEdit(i.id)}>{i.act}</button>}
            </li>
          )) : <li className="py-4 text-center text-xs text-muted">Every category is live, described and stocked.</li>}
        </ul>
      </section>
      <section className="oc rise rise-2 overflow-hidden p-5">
        <p className="flex items-center gap-2 text-xs font-bold text-ink"><span className="oc-ico tone-gold !size-8 !text-sm"><i className="ti ti-bulb" /></span>Merchandising tip</p>
        <p className="mt-3 text-xs leading-relaxed text-muted">Keep the main menu to <b className="text-ink">6 to 8 categories</b>. Shoppers scan quickly, so feature your best sellers and tuck seasonal or niche departments under “More”.</p>
      </section>
    </aside>
  );
}
