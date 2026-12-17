import type { CSSProperties } from "react";
import { attrByKey, type Variant } from "@/core/data/catalog";


export function Swatch({ attrKey, value }: { attrKey: string; value: string }) {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  const a = attrByKey(attrKey);
  const item = a && a.type === "swatch" ? a.values.find((x) => x.label === value) : undefined;
  return item && item.hex ? <span className="swatch" style={{ "--c": item.hex } as CSSProperties} /> : null;
}

export function OptChips({ v }: { v: Variant }) {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  return <>{Object.entries(v.options).map(([k, val]) => <span key={k} className="opt-chip"><Swatch attrKey={k} value={val} />{val}</span>)}</>;
}
