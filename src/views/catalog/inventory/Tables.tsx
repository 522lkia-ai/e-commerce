import { Link } from "react-router-dom";
import { OUTLETS, findItem, outletName, type Movement } from "@/core/data/catalog";
import { all_routes } from "@/routes/all_routes";
import { ago, fmtDateTime, moneyShort, num } from "@/utils/format";
import Chip from "@/components/ui/Chip";
import Thumb from "@/components/ui/Thumb";
import type { Selection } from "@/hooks/useSelection";
import { MOVE, label, type InvItem } from "./data";

const detailsHref = (id: string) => `${all_routes.productDetails}?id=${id}`;

interface StockProps {
  rows: InvItem[];
  outlet: string;
  selection: Selection;
  onAdjust: (sku: string) => void;
  onTransfer: (sku: string) => void;
}

export function StockTable({ rows, outlet, selection, onAdjust, onTransfer }: StockProps) {
  "use no memo"; // reads the mutable catalog store during render
  const all = outlet === "all";
  const keys = rows.map((i) => i.key);
  const selected = keys.filter((k) => selection.has(k)).length;
  return (
    <div className="overflow-x-auto">
      <table className={`tbl ${all ? "min-w-[68rem]" : "min-w-[52rem]"}`}>
        <thead>
          <tr>
            <th scope="col" className="w-10 !pr-0 pl-4">
              <input type="checkbox" className="cb" aria-label="Select all on this page" checked={keys.length > 0 && selected === keys.length}
                ref={(el) => { if (el) el.indeterminate = selected > 0 && selected < keys.length; }} onChange={(e) => selection.many(keys, e.target.checked)} />
            </th>
            <th scope="col">Item</th>
            {all ? OUTLETS.map((o) => <th key={o.id} scope="col" className="num" title={o.name}>{o.name.split(" ")[0]}</th>) : <th scope="col" className="num">{outletName(outlet)}</th>}
            <th scope="col" className="num">Total</th><th scope="col" className="num">Reorder</th><th scope="col">Status</th><th scope="col" className="num">Cover</th><th scope="col" className="num">Value</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => {
            const sel = selection.has(i.key);
            return (
              <tr key={i.key} className={sel ? "is-selected" : ""}>
                <td className="w-10 !pr-0 pl-4"><input type="checkbox" className="cb" checked={sel} onChange={(e) => selection.toggle(i.key, e.target.checked)} aria-label={`Select ${label(i)}`} /></td>
                <td>
                  <Link to={detailsHref(i.product.id)} className="group flex items-center gap-3">
                    <Thumb image={i.product.image} tone={i.product.tone} icon={i.product.icon} size="2.5rem" />
                    <div className="min-w-0">
                      <p className="max-w-[15rem] truncate text-[13px] font-bold text-ink transition group-hover:text-primary">{i.name}</p>
                      <p className="truncate text-[11px] text-muted">{i.label && <><span className="font-semibold text-ink/80">{i.label}</span> · </>}{i.sku}</p>
                    </div>
                  </Link>
                </td>
                {all ? OUTLETS.map((o) => <td key={o.id} className={`num ${i.outlets[o.id] ? "" : "text-muted"}`}>{i.outlets[o.id] || 0}</td>) : <td className="num font-extrabold">{i.at}</td>}
                <td className="num font-extrabold">{num(i.total)}</td><td className="num text-muted">{i.reorder}</td>
                <td><Chip status={i.state} /></td>
                <td className="num text-xs">{i.cover == null ? <span className="text-muted">No sales</span> : <b className={i.cover < 14 ? "text-orange-700" : i.cover > 120 ? "text-sky-700" : ""}>{i.cover}d</b>}</td>
                <td className="num text-xs">{moneyShort(i.value)}</td>
                <td>
                  <div className="flex justify-end gap-0.5 pr-2">
                    <button type="button" className="ibtn" onClick={() => onAdjust(i.sku)} aria-label={`Adjust ${label(i)}`} title="Adjust"><i className="ti ti-adjustments" /></button>
                    <button type="button" className="ibtn" onClick={() => onTransfer(i.sku)} aria-label={`Transfer ${label(i)}`} title="Transfer"><i className="ti ti-arrows-exchange" /></button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function MovesTable({ rows }: { rows: Movement[] }) {
  "use no memo"; // reads the mutable catalog store during render
  return (
    <div className="overflow-x-auto">
      <table className="tbl min-w-[58rem]">
        <thead><tr><th scope="col" className="pl-5">When</th><th scope="col">Type</th><th scope="col">Item</th><th scope="col" className="num">Qty</th><th scope="col">Location</th><th scope="col">Reference</th><th scope="col">Note</th></tr></thead>
        <tbody>
          {rows.map((m) => {
            const [icon, tone, name] = MOVE[m.type] || MOVE.adjust, tr = m.type === "transfer";
            const it = findItem(m.sku);
            return (
              <tr key={m.id}>
                <td className="whitespace-nowrap pl-5"><p className="text-xs font-semibold text-ink">{ago(m.t)}</p><p className="text-[11px] text-muted">{fmtDateTime(m.t)}</p></td>
                <td><span className={`inline-flex items-center gap-2 text-xs font-semibold tone-${tone}`}><span className="oc-ico !size-8 !text-sm"><i className={`ti ${icon}`} /></span>{name}</span></td>
                <td>
                  {it && it.product
                    ? <Link to={detailsHref(it.product.id)} className="block max-w-[14rem] truncate text-[13px] font-bold text-ink hover:text-primary">{m.name}</Link>
                    : <p className="max-w-[14rem] truncate text-[13px] font-bold text-ink">{m.name}</p>}
                  <p className="text-[11px] text-muted">{m.sku}</p>
                </td>
                <td className="num"><b className={tr ? "text-ink" : m.qty > 0 ? "text-emerald-700" : "text-orange-700"}>{tr ? num(m.qty) : (m.qty > 0 ? "+" : "−") + num(Math.abs(m.qty))}</b></td>
                <td className="whitespace-nowrap text-xs">{tr ? <>{outletName(m.outlet)} <i className="ti ti-arrow-right text-muted" /> {outletName(m.to)}</> : outletName(m.outlet)}</td>
                <td className="font-mono text-[11px] text-muted">{m.ref || "—"}</td><td className="max-w-[14rem] truncate text-xs text-muted">{m.note || ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
