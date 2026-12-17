import { useEffect, useReducer, useState } from "react";
import { attr, db, type Attribute } from "@/core/data/catalog";
import { plural } from "@/utils/format";
import Empty from "@/components/ui/Empty";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import ModuleHero from "@/components/module/ModuleHero";
import AttrDetail from "./attributes/AttrDetail";
import AddAttrDialog from "./attributes/AddAttrDialog";
import { toneOf, TYPES, usage } from "./attributes/helpers";

function buildKpis(): Kpi[] {
  const vals = db.attributes.reduce((s, a) => s + a.values.length, 0);
  const used = db.attributes.filter((a) => usage(a).products.length).length;
  const withOpts = new Set(db.variants.map((v) => v.productId)).size;
  return [
    { label: "Attributes", value: db.attributes.length, icon: "ti-adjustments-horizontal", tone: "gold", delta: `${db.attributes.filter((a) => a.variants).length} for variants`, deltaTone: "chip-sky", trend: [4, 5, 6, 6, 7, 8, 8], note: "Reusable product options" },
    { label: "Total values", value: vals, icon: "ti-list-details", tone: "sky", delta: `${(vals / (db.attributes.length || 1)).toFixed(1)} avg`, deltaTone: "chip-sky", trend: [20, 24, 27, 29, 31, 34, 37], note: "Across every attribute" },
    { label: "In use", value: used, icon: "ti-circle-check", tone: "sage", delta: `${db.attributes.length - used} unused`, deltaTone: db.attributes.length - used ? "chip-gold" : "chip-up", trend: [3, 3, 4, 4, 5, 5, 6], note: "Attributes driving live variants" },
    { label: "Products with options", value: withOpts, icon: "ti-package", tone: "plum", delta: `${db.variants.length} variants`, deltaTone: "chip-sky", trend: [6, 8, 9, 10, 11, 12, 13], note: "Products sold in more than one option" },
  ];
}

/** Product Attributes: master / detail editor with live storefront preview. */
export default function ProductAttributes() {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [selectedId, setSelectedId] = useState<string | undefined>(() => db.attributes[0]?.id);
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setQ(input), 140);
    return () => clearTimeout(t);
  }, [input]);

  const needle = q.toLowerCase();
  const list: Attribute[] = db.attributes.filter((a) => !q || (a.name + " " + a.values.map((v) => v.label).join(" ")).toLowerCase().includes(needle));
  const selected = selectedId ? attr(selectedId) : undefined;

  return (
    <div className="space-y-5">
      <ModuleHero
        group="catalog"
        groupTo="products"
        current="productAttributes"
        icon="ti-adjustments-horizontal"
        title="Product Attributes"
        description="Define reusable options like size, color or material. Their values power variants, storefront filters and the pickers on every product page."
        actions={<button type="button" className="btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25" onClick={() => setAdding(true)}><i className="ti ti-plus" />Add attribute</button>}
      />

      <KpiCards items={buildKpis()} animate={false} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" />

      <div className="grid gap-5 xl:grid-cols-[21rem_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <section className="oc rise rise-1 p-4" aria-labelledby="al-title">
            <div className="oc-head px-1"><h2 id="al-title" className="oc-title">Attributes</h2><span className="chip chip-muted">{list.length === db.attributes.length ? String(list.length) : `${list.length} of ${db.attributes.length}`}</span></div>
            <div className="sfld mt-3 !max-w-none"><i className="ti ti-search" /><input type="search" className="fld" placeholder="Search attributes…" aria-label="Search attributes" autoComplete="off" value={input} onChange={(e) => setInput(e.target.value)} /></div>
            <ul className="mt-3 space-y-2" aria-label="Attribute list">
              {list.length === 0 && <li className="py-6 text-center text-xs text-muted">No attributes match.</li>}
              {list.map((a) => {
                const u = usage(a);
                return (
                  <li key={a.id}>
                    <button type="button" className={`li-row tone-${toneOf(a)} ${a.id === selectedId ? "is-active" : ""}`} aria-pressed={a.id === selectedId} onClick={() => setSelectedId(a.id)}>
                      <span className="oc-ico !size-9 !text-base"><i className={`ti ${a.icon}`} /></span>
                      <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{a.name}</p><p className="text-[11px] text-muted">{plural(a.values.length, "value")} · {TYPES[a.type][0]}</p></div>
                      {u.products.length ? <span className="chip chip-up">{plural(u.products.length, "product")}</span> : <span className="chip chip-muted">Unused</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="min-w-0 space-y-5" aria-live="polite">
          {selected ? (
            <AttrDetail key={selected.id} a={selected} refresh={bump} onDeleted={() => { setSelectedId(db.attributes[0]?.id); bump(); }} />
          ) : (
            <section className="oc p-5">
              <Empty icon="ti-adjustments-off" title="No attribute selected" text="Pick an attribute on the left, or create a new one."
                action={<button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" onClick={() => setAdding(true)}><i className="ti ti-plus" />Add attribute</button>} />
            </section>
          )}
        </div>
      </div>

      <AddAttrDialog visible={adding} onHide={() => setAdding(false)} onCreated={(id) => { setSelectedId(id); bump(); }} />
    </div>
  );
}

