import type { CSSProperties, ReactNode } from "react";
import { avatarFor, img } from "@/core/data/catalog";

const AV = [
  "linear-gradient(135deg,#c98a1b,#e8a93a)",
  "linear-gradient(135deg,#4f9a6a,#6fd39a)",
  "linear-gradient(135deg,#4f86b5,#8cc0ec)",
  "linear-gradient(135deg,#d0643f,#f0a27f)",
  "linear-gradient(135deg,#8a5fb0,#c4a2e6)",
];

export function Avatar({ name, size = "2.4rem" }: { name: string; size?: string }) {
  const style = { "--s": size, "--bg": AV[String(name).length % AV.length] } as CSSProperties;
  return <span className="avatar" style={style}><img src={img(avatarFor(name))} alt="" loading="lazy" /></span>;
}

export function CellTitle({ title, sub }: { title: ReactNode; sub?: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[13px] font-bold text-ink">{title}</p>
      {sub != null && sub !== "" && <p className="truncate text-[11px] text-muted">{sub}</p>}
    </div>
  );
}

/** Avatar + name (+ sub line). */
export default function Person({ name, sub }: { name: string; sub?: string }) {
  return <div className="flex items-center gap-3"><Avatar name={name} /><CellTitle title={name} sub={sub} /></div>;
}

export function IconTile({ icon, tone = "gold", size = "2.4rem" }: { icon: string; tone?: string; size?: string }) {
  return <span className={`oc-ico tone-${tone}`} style={{ width: size, height: size }}><i className={`ti ${icon}`} /></span>;
}
