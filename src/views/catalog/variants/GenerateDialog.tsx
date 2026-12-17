import { useState, type CSSProperties, type FormEvent } from "react";
import { attrByKey, combos, comboKey, db, optKey, outletsTotal, product as getProduct, variantsOf, type Attribute } from "@/core/data/catalog";
import { plural } from "@/utils/format";
import { Select } from "@/components/prime/Select";
import PanelDialog from "../panel/PanelDialog";
import { persist, toast } from "../panel/toast";
import { MAX_VARIANTS, optName } from "./constants";
import { createVariants } from "./create";

interface Props {
  visible: boolean;
  initialPid: string;
  onHide: () => void;
  onCreated: (pid: string) => void;
}

type Sel = Record<string, Set<string>>;

const attrList = (): Attribute[] => db.attributes.filter((a) => a.variants && a.values.length);

function preselect(pid: string): Sel {
  const sel: Sel = {};
  variantsOf(pid).forEach((v) => Object.entries(v.options).forEach(([k, val]) => {
    const a = attrByKey(k);
    if (a) (sel[a.id] = sel[a.id] || new Set()).add(val);
  }));
  return sel;
}

function GenerateForm({ initialPid, onHide, onCreated }: Omit<Props, "visible">) {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  const prods = db.products.filter((p) => p.status !== "archived");
  const [pid, setPid] = useState(initialPid);
  const [sel, setSel] = useState<Sel>(() => preselect(initialPid));
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [priceErr, setPriceErr] = useState("");

  const p = getProduct(pid);
  const existing = variantsOf(pid);
  const active = attrList().filter((a) => sel[a.id] && sel[a.id].size);
  const spec: [string, string[]][] = active.map((a) => [optKey(a.id), a.values.map((v) => v.label).filter((l) => sel[a.id].has(l))]);
  const list = spec.length ? combos(spec) : [];
  const have = new Set(existing.map((v) => comboKey(v.options)));
  const fresh = list.filter((o) => !have.has(comboKey(o)));
  const exKeys = existing.length ? Object.keys(existing[0].options).sort().join() : "";
  const newKeys = active.map((a) => optKey(a.id)).sort().join();
  const conflict = existing.length > 0 && list.length > 0 && exKeys !== newKeys;
  const carry = !existing.length && p && p.outlets ? outletsTotal(p.outlets) : 0;
  const bad = !!conflict || list.length > MAX_VARIANTS;
  const disabled = !fresh.length || bad;

  const changeProduct = (id: string) => { setPid(id); setSel(preselect(id)); };
  const toggleUse = (a: Attribute, on: boolean) => {
    const next = { ...sel };
    if (on) next[a.id] = new Set(a.values.slice(0, Math.min(2, a.values.length)).map((v) => v.label)); else delete next[a.id];
    setSel(next);
  };
  const toggleVal = (a: Attribute, val: string) => {
    const set = new Set(sel[a.id]);
    if (set.has(val)) {
      if (set.size === 1) { toast("Keep at least one value, or untick the option.", "info"); return; }
      set.delete(val);
    } else set.add(val);
    setSel({ ...sel, [a.id]: set });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!p || !fresh.length || disabled) return;
    const priceN = price === "" ? p.price : Number(price);
    const stockN = Math.max(0, Math.floor(Number(stock) || 0));
    if (!(priceN >= 0)) { setPriceErr("Enter a valid price."); return; }
    createVariants(p, fresh, list.length, priceN, stockN);
    persist();
    onHide();
    toast(`${plural(fresh.length, "variant")} created for ${p.name}`);
    onCreated(p.id);
  };

  return (
    <form className="dlg-panel" onSubmit={submit} noValidate>
      <div className="dlg-head">
        <span className="oc-ico tone-gold !size-11 !text-xl"><i className="ti ti-wand" /></span>
        <div className="min-w-0 flex-1"><p className="text-base font-extrabold text-ink">Generate variants</p><p className="truncate text-xs text-muted">{p ? `${p.name} · ${p.sku}` : ""}</p></div>
        <button type="button" className="ibtn" onClick={onHide} aria-label="Close"><i className="ti ti-x" /></button>
      </div>
      <div className="dlg-body space-y-4">
        <div data-field>
          <label className="fld-label" htmlFor="gen-product">Product</label>
          <Select value={pid} onChange={(v) => v && changeProduct(String(v))} ariaLabel="Product" filter
            options={prods.map((x) => ({ value: x.id, label: x.name + (variantsOf(x.id).length ? ` (${variantsOf(x.id).length} variants)` : "") }))} />
        </div>
        <div>
          <p className="fld-label">Options and values</p>
          <div className="grid gap-3 md:grid-cols-2">
            {attrList().map((a) => {
              const used = sel[a.id];
              return (
                <div key={a.id} className={`rounded-2xl border p-3 transition ${used ? "border-primary/50 bg-primary/5" : "border-line"}`}>
                  <label className="flex cursor-pointer items-center gap-3">
                    <input type="checkbox" className="cb" checked={!!used} onChange={(e) => toggleUse(a, e.target.checked)} aria-label={`Use ${a.name}`} />
                    <span className="oc-ico tone-gold !size-8 !text-sm"><i className={`ti ${a.icon}`} /></span>
                    <b className="text-xs text-ink">{a.name}</b>
                    <span className="ml-auto text-[11px] text-muted">{a.values.length} values</span>
                  </label>
                  {used && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {a.values.map((v) => (
                        <button key={v.id} type="button" className="vchip" aria-pressed={used.has(v.label)} onClick={() => toggleVal(a, v.label)}>
                          {a.type === "swatch" && v.hex && <span className="swatch" style={{ "--c": v.hex } as CSSProperties} />}{v.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div data-field>
            <label className="fld-label" htmlFor="gen-price">Price for new variants</label>
            <div className="fld-group"><span className="fld-pre">₹</span><input id="gen-price" type="number" min={0} className={`fld has-pre tabular-nums ${priceErr ? "is-invalid" : ""}`} placeholder="Product price" value={price} onChange={(e) => { setPrice(e.target.value); setPriceErr(""); }} /></div>
            {priceErr && <p className="fld-error" role="alert">{priceErr}</p>}
          </div>
          <div data-field>
            <label className="fld-label" htmlFor="gen-stock">Starting stock each</label>
            <input id="gen-stock" type="number" min={0} step={1} className="fld tabular-nums" placeholder="0" value={stock} onChange={(e) => setStock(e.target.value)} />
          </div>
        </div>
        <p className={`rounded-2xl p-3 text-xs ${bad ? "bg-danger/10 text-danger" : "bg-surface-2 text-muted"}`} role="status">
          {!list.length ? "Tick at least one option and choose its values."
            : conflict ? <>This product already has variants on <b>{Object.keys(existing[0].options).map(optName).join(" × ")}</b>. Keep the same option types, or delete the existing variants first.</>
            : list.length > MAX_VARIANTS ? `That is ${list.length} combinations. The limit is ${MAX_VARIANTS}.`
            : <><b className="text-ink">{plural(fresh.length, "new variant")}</b> will be created{list.length - fresh.length ? `, ${list.length - fresh.length} already exist and stay untouched` : ""}.{carry ? ` The product’s current ${plural(carry, "unit")} of stock moves to the first new variant.` : ""}</>}
        </p>
      </div>
      <div className="dlg-foot">
        <button type="button" className="btn-soft" onClick={onHide}>Cancel</button>
        <button type="submit" className={`btn-primary !rounded-xl !px-3.5 !py-2 ${disabled ? "opacity-50" : ""}`} disabled={disabled}><i className="ti ti-check" />Create variants</button>
      </div>
    </form>
  );
}

export default function GenerateDialog({ visible, initialPid, onHide, onCreated }: Props) {
  return (
    <PanelDialog visible={visible} onHide={onHide} size="dlg-lg">
      {visible && <GenerateForm initialPid={initialPid} onHide={onHide} onCreated={onCreated} />}
    </PanelDialog>
  );
}
