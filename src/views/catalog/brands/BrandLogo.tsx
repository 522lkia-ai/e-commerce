import type { CSSProperties } from "react";
import { initials, logoSrc } from "./model";

interface Props { name: string; from: string; to: string; logo?: string; size?: string }

/** Gradient tile with initials, or the uploaded logo image. */
export default function BrandLogo({ name, from, to, logo, size = "3.5rem" }: Props) {
  const src = logoSrc(logo || "");
  const style = { "--s": size, "--bg": `linear-gradient(135deg, ${from}, ${to})`, "--glow": `${from}88` } as CSSProperties;
  return <span className="brand-logo" style={style}>{src ? <img src={src} alt="" className="size-full rounded-[inherit] object-cover" /> : initials(name)}</span>;
}
