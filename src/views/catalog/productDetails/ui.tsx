import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { avatarFor, img, type Product } from "@/core/data/catalog";
import { ago, fmtDate } from "@/utils/format";
import { toast } from "../products/toast";
import type { ShopCustomer, ShopOrder } from "./shop";

export const FLUSH = "!p-0 overflow-hidden [&>div:first-child]:px-5 [&>div:first-child]:pt-5";

interface CardProps { icon: string; title: ReactNode; aside?: ReactNode; className?: string; children: ReactNode }
export function Card({ icon, title, aside, className = "", children }: CardProps) {
  return (
    <section className={`oc p-5 ${className}`.trim()}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="panel-title"><i className={`ti ${icon}`} />{title}</h3>{aside}</div>
      {children}
    </section>
  );
}

export function RouteLink({ to, children, className = "text-xs font-semibold text-primary hover:underline" }: { to: string; children: ReactNode; className?: string }) {
  return <Link to={to} className={className}>{children}</Link>;
}

export function TabBtn({ tab, onTab, children }: { tab: string; onTab: (t: string) => void; children: ReactNode }) {
  return <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={() => onTab(tab)}>{children}</button>;
}

export async function copyText(text: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); toast("Copied to clipboard", "info"); } catch { toast("Could not copy", "warning"); }
}

export function CopyBtn({ text }: { text: string }) {
  return <button type="button" className="cd-copy" aria-label={`Copy ${text}`} title="Copy" onClick={() => void copyText(text)}><i className="ti ti-copy" /></button>;
}

export function Metric({ label, value, tone = "gold", icon = "" }: { label: string; value: ReactNode; tone?: string; icon?: string }) {
  return (
    <div className={`row-tint tone-${tone} py-2.5 text-center`}>
      <dt className="text-[10px] text-muted">{icon && <><i className={`ti ${icon}`} />{" "}</>}{label}</dt>
      <dd className="text-sm font-extrabold tabular-nums text-ink">{value}</dd>
    </div>
  );
}

/** A two-column definition list: rows = [label, value]. */
export function Dl({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line rounded-2xl border border-line text-xs">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-4 px-3.5 py-2.5"><dt className="shrink-0 text-muted">{k}</dt><dd className="min-w-0 text-right font-semibold text-ink">{v}</dd></div>
      ))}
    </dl>
  );
}

export function Fact({ icon, label, value, note, tone = "gold" }: { icon: string; label: string; value: ReactNode; note?: ReactNode; tone?: string }) {
  return (
    <div className={`pd-fact tone-${tone}`}>
      <span className="pd-fact-ico"><i className={`ti ${icon}`} /></span>
      <div className="min-w-0"><p className="pd-fact-label">{label}</p><p className="pd-fact-value">{value}</p>{note ? <p className="pd-fact-note">{note}</p> : null}</div>
    </div>
  );
}

/* ---------------- shop-side helpers (customers and orders) ---------------- */
const GRAD = [["#b9740f", "#f0b84e"], ["#0e8a9c", "#22b8cf"], ["#6d4aa8", "#a78bfa"], ["#b45a32", "#f0a27f"], ["#3d7a55", "#6fd39a"], ["#2f6694", "#4f86b5"], ["#c0577f", "#f472b6"]];
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export function CustAvatar({ c, size = "2.5rem" }: { c: ShopCustomer; size?: string }) {
  const src = img(c.avatar || avatarFor(c.name));
  const g = GRAD[(parseInt(String(c.id).replace(/\D/g, ""), 10) || 0) % GRAD.length];
  return (
    <span className="avatar" style={{ "--s": size, "--bg": `linear-gradient(135deg,${g[0]},${g[1]})` } as CSSProperties}>
      {src ? <img src={src} alt="" loading="lazy" /> : initials(c.name)}
    </span>
  );
}
export const CustLink = ({ c }: { c: ShopCustomer }) => <Link to={`${all_routes.customerDetails}?id=${c.id}`} className="font-bold text-ink hover:text-primary">{c.name}</Link>;
export const OrderLink = ({ id }: { id: string }) => <Link to={`${all_routes.orderDetails}?id=${id}`} className="font-bold text-ink hover:text-primary">#{id}</Link>;

const ORDER_CHIPS: Record<string, [string, string]> = { new: ["chip-sky", "New"], pending: ["chip-gold", "Pending"], processing: ["chip-plum", "Processing"], shipped: ["chip-sky", "Shipped"], delivered: ["chip-up", "Delivered"], cancelled: ["chip-muted", "Cancelled"], returned: ["chip-down", "Returned"] };
export function OrderChip({ o }: { o: ShopOrder }) {
  const [cls, text] = ORDER_CHIPS[o.status] ?? ["chip-muted", o.status];
  return <span className={`chip ${cls}`}><span className="dot" />{text}</span>;
}
export function DateCell({ iso }: { iso: string }) {
  return (
    <>
      <p className="whitespace-nowrap text-xs font-semibold text-ink">{fmtDate(iso)}</p>
      <p className="whitespace-nowrap text-[11px] text-muted">{new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
    </>
  );
}

export const upper = (s: string) => s.replace(/^./, (m) => m.toUpperCase());
export const dimsText = (p: Product) => ((p.dims || []).length ? `${p.dims.join(" × ")} cm` : "—");
export { ago };
