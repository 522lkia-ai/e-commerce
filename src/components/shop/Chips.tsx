"use no memo";
import { CHIPS, type ChipKind } from "./constants";
import type { Order } from "@/core/data/shop";

/** Status chip. `kind` picks the vocabulary: order, pay, txn, refund, invoice, ship or the generic `state`. Unknown keys render muted. */
export function Chip({ kind, status, label }: { kind: ChipKind; status: string; label?: string }) {
  const [cls, text] = CHIPS[kind]?.[status] ?? ["chip-muted", String(status)];
  return <span className={`chip ${cls}`}><span className="dot" />{label || text}</span>;
}
export const OrderChip = ({ o }: { o: Pick<Order, "status"> }) => <Chip kind="order" status={o.status} />;
export const PayChip = ({ o }: { o: Pick<Order, "payment"> }) => <Chip kind="pay" status={o.payment.status} />;
