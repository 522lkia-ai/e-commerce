import { skuItems, type SkuItem } from "@/core/data/catalog";
import FldSelect from "@/components/prime/FldSelect";

/** SKU picker grouped by product, like the template's `itemOptions()` (an optgroup per product, "Variant · SKU" options). */
export default function ItemSelect({ id, value, onChange, small }: { id?: string; value: string; onChange: (sku: string) => void; small?: boolean }) {
  const groups = new Map<string, { name: string; list: SkuItem[] }>();
  skuItems().forEach((i) => {
    const g = groups.get(i.product.id) ?? { name: i.name, list: [] };
    g.list.push(i);
    groups.set(i.product.id, g);
  });
  return (
    <FldSelect id={id} className={small ? "fld fld-sm" : "fld"} aria-label="Item" value={value} onChange={(e) => e.target.value && onChange(e.target.value)}>
      {[...groups.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([pid, g]) => (
        <optgroup key={pid} label={g.name}>
          {g.list.map((i) => <option key={i.sku} value={i.sku}>{`${i.label || "Default"} · ${i.sku}`}</option>)}
        </optgroup>
      ))}
    </FldSelect>
  );
}
