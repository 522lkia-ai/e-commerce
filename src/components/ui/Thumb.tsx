import type { CSSProperties } from "react";
import { img } from "@/core/data/catalog";

interface ThumbProps {
  image?: string | null;
  tone?: string;
  icon?: string;
  size?: string;
}

/** Product/brand thumbnail (.pth): photo when there is one, otherwise a toned icon. */
export default function Thumb({ image, tone = "gold", icon = "ti-package", size = "2.75rem" }: ThumbProps) {
  const src = image ? img(image) : "";
  return (
    <span className={`pth tone-${tone}`} style={{ "--s": size } as CSSProperties}>
      {src ? <img src={src} alt="" loading="lazy" /> : <i className={`ti ${icon}`} />}
    </span>
  );
}
