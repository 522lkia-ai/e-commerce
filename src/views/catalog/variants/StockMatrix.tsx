import type { CSSProperties, ReactNode } from "react";
import type { Variant } from "@/core/data/catalog";
import { optName, STATE_COLOR } from "./constants";
import { Swatch } from "./parts";

interface Props {
  vs: Variant[];
  stockOf: (v: Variant) => number;
  stateOf: (v: Variant) => "ok" | "low" | "out";
  onGoto: (id: string) => void;
}

export default function StockMatrix({ vs, stockOf, stateOf, onGoto }: Props) {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  const keys = Object.keys(vs[0].options);
  const legend = (
    <p className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-muted">
      {(["ok", "low", "out"] as const).map((s) => (
        <span key={s} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: STATE_COLOR[s] }} />{{ ok: "Healthy", low: "At or below reorder point", out: "Out of stock" }[s]}</span>
      ))}
      <span>Click a cell to jump to that variant.</span>
    </p>
  );
  const cell = (v: Variant) => {
    const n = Math.max(0, stockOf(v)), label = Object.values(v.options).join(" ");
    return <button key={v.id} type="button" className="matrix-cell" style={{ "--tone": STATE_COLOR[stateOf(v)] } as CSSProperties} title={`${Object.values(v.options).join(" / ")}: ${n} in stock`} aria-label={`${label}: ${n} in stock`} onClick={() => onGoto(v.id)}>{n}</button>;
  };

  if (keys.length === 1) {
    const max = Math.max(1, ...vs.map((v) => stockOf(v)));
    return (
      <>
        <ul className="space-y-2.5">
          {vs.map((v) => (
            <li key={v.id} className="bar-row !grid-cols-[minmax(0,9rem)_1fr_3rem]">
              <span className="flex items-center gap-1.5 truncate font-semibold text-ink"><Swatch attrKey={keys[0]} value={Object.values(v.options)[0]} />{Object.values(v.options)[0]}</span>
              <span className="stock-bar" style={{ "--tone": STATE_COLOR[stateOf(v)] } as CSSProperties}><span style={{ width: `${Math.round(stockOf(v) / max * 100)}%` }} /></span>
              <b className="text-right tabular-nums">{stockOf(v)}</b>
            </li>
          ))}
        </ul>
        {legend}
      </>
    );
  }
  if (keys.length === 2) {
    const rows = [...new Set(vs.map((v) => v.options[keys[0]]))], cols = [...new Set(vs.map((v) => v.options[keys[1]]))];
    return (
      <>
        <div className="overflow-x-auto">
          <div className="matrix min-w-[28rem]" style={{ gridTemplateColumns: `8rem repeat(${cols.length},minmax(4.5rem,1fr))` }}>
            <div className="matrix-head !justify-items-start text-left"><span>{optName(keys[0])} ↓ / {optName(keys[1])} →</span></div>
            {cols.map((c) => <div key={c} className="matrix-head flex items-center gap-1"><Swatch attrKey={keys[1]} value={c} />{c}</div>)}
            {rows.map((r) => (
              <RowFrag key={r}>
                <div className="matrix-head !justify-items-start flex items-center gap-1.5 text-left !text-[12px] text-ink"><Swatch attrKey={keys[0]} value={r} />{r}</div>
                {cols.map((c) => {
                  const v = vs.find((x) => x.options[keys[0]] === r && x.options[keys[1]] === c);
                  return v ? cell(v) : <span key={c} className="matrix-cell opacity-40">—</span>;
                })}
              </RowFrag>
            ))}
          </div>
        </div>
        {legend}
      </>
    );
  }
  return <p className="rounded-2xl border border-dashed border-line p-6 text-center text-xs text-muted">The matrix shows up to two options. This product has more, so use the table view.</p>;
}

function RowFrag({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
