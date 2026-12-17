const STATUS: Record<string, [cls: string, text: string]> = {
  active: ["chip-up", "Active"], draft: ["chip-gold", "Draft"], archived: ["chip-muted", "Archived"], inactive: ["chip-muted", "Inactive"],
  out: ["chip-down", "Out of stock"], low: ["chip-gold", "Low stock"], ok: ["chip-up", "In stock"], over: ["chip-sky", "Overstock"],
  pending: ["chip-gold", "Pending"], approved: ["chip-up", "Approved"], rejected: ["chip-down", "Rejected"], flagged: ["chip-down", "Flagged"],
  ordered: ["chip-sky", "Ordered"], received: ["chip-up", "Received"], cancelled: ["chip-muted", "Cancelled"],
};

/** Status chip for catalog states (active, draft, low, out, pending, approved ...). Unknown keys render muted. */
export default function Chip({ status, label }: { status: string; label?: string }) {
  const [cls, text] = STATUS[status] ?? ["chip-muted", status];
  return <span className={`chip ${cls}`}><span className="dot" />{label ?? text}</span>;
}
