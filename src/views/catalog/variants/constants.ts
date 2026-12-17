import { attrByKey } from "@/core/data/catalog";

export const STATE_COLOR = { ok: "#4f9a6a", low: "#c98a1b", out: "#d0643f" } as const;
export const STATE_LABEL = { ok: "In stock", low: "Low", out: "Out" } as const;
export const MAX_VARIANTS = 100;

export const optName = (key: string) => (attrByKey(key) || { name: key }).name;
