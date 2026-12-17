import { db, optKey, TONES, uid, type Attribute } from "@/core/data/catalog";

export const ATTR_ICONS = ["ti-palette", "ti-ruler-2", "ti-layers-intersect", "ti-database", "ti-bluetooth", "ti-bottle", "ti-keyboard", "ti-cookie", "ti-packages", "ti-weight", "ti-bolt", "ti-shirt", "ti-diamond", "ti-leaf", "ti-flame", "ti-droplet"];
export const TYPES: Record<string, [string, string]> = { button: ["Buttons", "ti-rectangle"], swatch: ["Swatches", "ti-palette"], dropdown: ["Dropdown", "ti-selector"] };
export type FlagKey = "variants" | "filterable" | "visible" | "required";
export const FLAGS: [FlagKey, string, string, string][] = [
  ["variants", "Use for variants", "Lets products split into variants by this option.", "ti-versions"],
  ["filterable", "Filter on storefront", "Shows it in the shop’s filter sidebar.", "ti-filter"],
  ["visible", "Show on product page", "Displays the picker to shoppers.", "ti-eye"],
  ["required", "Required choice", "Shoppers must pick a value to add to cart.", "ti-asterisk"],
];

export function usage(a: Attribute) {
  const k = optKey(a.id);
  const vs = db.variants.filter((v) => Object.prototype.hasOwnProperty.call(v.options, k));
  return { variants: vs.length, products: [...new Set(vs.map((v) => v.productId))] };
}
export const valueUse = (a: Attribute, label: string) => db.variants.filter((v) => v.options[optKey(a.id)] === label).length;
export const toneOf = (a: Attribute) => TONES[Math.max(0, db.attributes.indexOf(a)) % TONES.length];

export function parseValues(text: string): string[] {
  const seen = new Set<string>();
  return text.split(/[,\n]/).map((s) => s.trim()).filter((s) => {
    const k = s.toLowerCase();
    if (!s || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function addValues(a: Attribute, labels: string[], hex?: string) {
  const have = new Set(a.values.map((v) => v.label.toLowerCase()));
  const fresh = labels.filter((l) => !have.has(l.toLowerCase()));
  fresh.forEach((l) => a.values.push({ id: uid("v"), label: l, ...(a.type === "swatch" ? { hex: hex || "#9ca3af" } : {}) }));
  return { added: fresh.length, skipped: labels.length - fresh.length };
}

export function removeAttribute(id: string): void {
  db.attributes = db.attributes.filter((x) => x.id !== id);
  // keep any saved set data consistent (sets are no longer shown in the UI)
  (db.sets || []).forEach((s) => { s.attrs = s.attrs.filter((x) => x !== id); });
}
