import { num } from "@/utils/format";

interface PagerProps {
  page: number;
  per: number;
  total: number;
  onChange: (next: { page: number; per: number }) => void;
  sizes?: number[];
}

/** "Showing 1–10 of 42" + rows-per-page + numbered pagination (.pager). */
export default function Pager({ page, per, total, onChange, sizes = [10, 20, 50] }: PagerProps) {
  const pages = Math.max(1, Math.ceil(total / per));
  const from = total ? (page - 1) * per + 1 : 0;
  const to = Math.min(total, page * per);
  const nums: (number | "…")[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== "…") nums.push("…");
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-muted">Showing <b className="text-ink">{from}–{to}</b> of <b className="text-ink">{num(total)}</b></p>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs text-muted">
          Rows
          <select className="fld fld-sm !w-auto" aria-label="Rows per page" value={per} onChange={(e) => onChange({ page: 1, per: Number(e.target.value) })}>
            {sizes.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button type="button" className="pager disabled:opacity-40" disabled={page <= 1} aria-label="Previous page" onClick={() => onChange({ page: page - 1, per })}><i className="ti ti-chevron-left" /></button>
          {nums.map((n, i) =>
            n === "…" ? (
              <span key={`gap${i}`} className="px-1 text-xs text-muted">…</span>
            ) : (
              <button key={n} type="button" className={`pager ${n === page ? "is-active" : ""}`} aria-current={n === page ? "page" : undefined} onClick={() => onChange({ page: n, per })}>{n}</button>
            ),
          )}
          <button type="button" className="pager disabled:opacity-40" disabled={page >= pages} aria-label="Next page" onClick={() => onChange({ page: page + 1, per })}><i className="ti ti-chevron-right" /></button>
        </nav>
      </div>
    </div>
  );
}
