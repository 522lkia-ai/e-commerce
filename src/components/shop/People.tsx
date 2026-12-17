"use no memo";
import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { avatarFor } from "@/core/data/catalog";
import { customer, img, initials, type Customer } from "@/core/data/shop";

const GRAD = [["#b9740f", "#f0b84e"], ["#0e8a9c", "#22b8cf"], ["#6d4aa8", "#a78bfa"], ["#b45a32", "#f0a27f"], ["#3d7a55", "#6fd39a"], ["#2f6694", "#4f86b5"], ["#c0577f", "#f472b6"]];

/** Round-cornered customer photo (or initials). */
export function Avatar({ c, size = "2.5rem" }: { c: Pick<Customer, "id" | "name" | "avatar">; size?: string }) {
  const src = img(c.avatar || avatarFor(c.name));
  const g = GRAD[(parseInt(String(c.id).replace(/\D/g, ""), 10) || 0) % GRAD.length];
  return (
    <span className="avatar" style={{ "--s": size, "--bg": `linear-gradient(135deg,${g[0]},${g[1]})` } as CSSProperties}>
      {src ? <img src={src} alt="" loading="lazy" /> : initials(c.name)}
    </span>
  );
}

/** Link to the customer's details page. */
export function CustLink({ c, children }: { c: Pick<Customer, "id" | "name">; children?: ReactNode }) {
  return <Link to={`${all_routes.customerDetails}?id=${encodeURIComponent(c.id)}`} className="font-bold text-ink hover:text-primary">{children ?? c.name}</Link>;
}

/** Avatar + linked name + sub line (city by default). Pass `c` undefined/null for a guest. `sub` overrides the second line. */
export function CustCell({ c, sub }: { c?: Customer | null; sub?: ReactNode }) {
  if (!c) return <span className="text-xs text-muted">Guest</span>;
  return (
    <div className="flex items-center gap-2.5">
      <Avatar c={c} size="2.2rem" />
      <div className="min-w-0">
        <p className="truncate text-[13px]"><CustLink c={c} /></p>
        <p className="truncate text-[11px] text-muted">{sub == null ? c.city : sub}</p>
      </div>
    </div>
  );
}
/** CustCell that looks the customer up by id. */
export const CustCellById = ({ id, sub }: { id: string; sub?: ReactNode }) => <CustCell c={customer(id)} sub={sub} />;

/** "#ORD-1001" link to the order details page. */
export function OrderLink({ id }: { id: string }) {
  return <Link to={`${all_routes.orderDetails}?id=${encodeURIComponent(id)}`} className="font-bold text-ink hover:text-primary">#{id}</Link>;
}
