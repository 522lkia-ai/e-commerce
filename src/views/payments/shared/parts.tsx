"use no memo";
import { Link } from "react-router-dom";
import type { Order } from "@/core/data/shop";
import { money } from "@/utils/format";
import { orderHref } from "./helpers";

/** Order lines list used in the drawers. */
export function OrderLines({ o }: { o: Order }) {
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line text-xs">
      {o.items.map((l, i) => (
        <li key={i} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
          <span className="min-w-0 truncate font-semibold text-ink">{l.name} <span className="font-normal text-muted">× {l.qty}</span></span>
          <b className="tabular-nums">{money(l.price * l.qty)}</b>
        </li>
      ))}
    </ul>
  );
}

/** "View order" link used in drawer footers. */
export const ViewOrderLink = ({ id }: { id: string }) => <Link to={orderHref(id)} className="btn-soft"><i className="ti ti-external-link" />View order</Link>;

export const Dash = () => <span className="text-muted">—</span>;
