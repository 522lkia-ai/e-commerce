"use no memo";
import type { ReactNode } from "react";
import Thumb from "@/components/ui/Thumb";
import { CHANNELS, PAY, partner, shipMethod, type OrderLine } from "@/core/data/shop";
import { fmtDate } from "@/utils/format";

/** Payment method with its icon. */
export function PayMethod({ method }: { method: string }) {
  const p = (PAY as Record<string, { label: string; icon: string }>)[method] || { label: method, icon: "ti-coin" };
  return <span className="inline-flex items-center gap-1.5 text-xs font-semibold"><i className={`ti ${p.icon} text-sm text-muted`} />{p.label}</span>;
}

/** Sales channel (POS counter / Website / Mobile app) with its icon. */
export function ChannelTag({ channel }: { channel: string }) {
  const [label, icon] = (CHANNELS as Record<string, [string, string]>)[channel] || [channel, "ti-world"];
  return <span className="inline-flex items-center gap-1.5 text-xs"><i className={`ti ${icon} text-sm text-muted`} />{label}</span>;
}

/** Date on the first line, time under it. */
export function DateCell({ iso }: { iso: string }) {
  return (
    <>
      <p className="whitespace-nowrap text-xs font-semibold text-ink">{fmtDate(iso)}</p>
      <p className="whitespace-nowrap text-[11px] text-muted">{new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
    </>
  );
}

/** Courier partner with its brand dot; "—" when unknown. */
export function PartnerTag({ id }: { id: string }) {
  const p = partner(id);
  return p
    ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold"><span className="size-2.5 rounded-full" style={{ background: p.from }} />{p.name}</span>
    : <span className="text-xs text-muted">—</span>;
}

/** Name of a shipping method by id. */
export const methodName = (id: string): string => shipMethod(id)?.name || id;

/** Overlapping product thumbs + first item name + "n items · +x more". */
export function ItemThumbs({ items, max = 3 }: { items: Pick<OrderLine, "name" | "qty" | "image" | "icon" | "tone">[]; max?: number }) {
  if (!items.length) return <span className="text-xs text-muted">—</span>;
  const qty = items.reduce((s, l) => s + l.qty, 0);
  return (
    <div className="flex items-center">
      <div className="flex -space-x-2">
        {items.slice(0, max).map((l, i) => <span key={i} className="rounded-[0.85rem] ring-2 ring-surface"><Thumb image={l.image} icon={l.icon} tone={l.tone} size="2.1rem" /></span>)}
      </div>
      <span className="ml-2.5 min-w-0">
        <span className="block max-w-[10rem] truncate text-xs font-semibold text-ink">{items[0].name}</span>
        <span className="block text-[11px] text-muted">{qty} {qty === 1 ? "item" : "items"}{items.length > 1 ? ` · +${items.length - 1} more` : ""}</span>
      </span>
    </div>
  );
}

/** Small grey tag (.tag). */
export const Tag = ({ children }: { children: ReactNode }) => <span className="tag">{children}</span>;
