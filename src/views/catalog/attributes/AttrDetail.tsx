import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { attr, db, optKey, product as getProduct, type Attribute } from "@/core/data/catalog";
import { plural } from "@/utils/format";
import { confirmBox } from "@/components/prime/ConfirmBox";
import Switch from "@/components/ui/Switch";
import Thumb from "@/components/ui/Thumb";
import CommitInput from "../panel/CommitInput";
import ColorPick from "../panel/ColorPick";
import { persist, toast } from "../panel/toast";
import { addValues, FLAGS, removeAttribute, parseValues, toneOf, TYPES, usage, valueUse } from "./helpers";
import FldSelect from "@/components/prime/FldSelect";

interface Props {
  a: Attribute;
  refresh: () => void;
  onDeleted: () => void;
}

function Preview({ a, sel, setSel }: { a: Attribute; sel: Record<string, string>; setSel: (label: string) => void }) {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  if (!a.values.length) return <p className="rounded-2xl border border-dashed border-line p-5 text-center text-xs text-muted">Add a value to see how shoppers will pick it.</p>;
  const cur = a.values.some((v) => v.label === sel[a.id]) ? sel[a.id] : a.values[0].label;
  return (
    <div className="rounded-2xl border border-line bg-surface-2/70 p-4">
      <p className="text-xs text-muted">{a.name}: <b className="text-ink">{cur}</b>{a.required && <> <span className="text-danger">*</span></>}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2.5">
        {a.type === "swatch" && a.values.map((v) => (
          <button key={v.id} type="button" aria-label={v.label} aria-pressed={v.label === cur} title={v.label} onClick={() => setSel(v.label)} className="size-9 rounded-full transition hover:scale-110"
            style={{ background: v.hex || "#999", boxShadow: `inset 0 0 0 1px rgb(0 0 0/.18)${v.label === cur ? ",0 0 0 2px var(--surface),0 0 0 4px var(--color-primary)" : ""}` }} />
        ))}
        {a.type === "dropdown" && (
          <FldSelect className="fld max-w-xs" aria-label={a.name} value={cur} onChange={(e) => setSel(e.target.value)}>
            {a.values.map((v) => <option key={v.id}>{v.label}</option>)}
          </FldSelect>
        )}
        {a.type !== "swatch" && a.type !== "dropdown" && a.values.map((v) => (
          <button key={v.id} type="button" className="vchip" aria-pressed={v.label === cur} onClick={() => setSel(v.label)}>{v.label}</button>
        ))}
      </div>
    </div>
  );
}

export default function AttrDetail({ a: attribute, refresh, onDeleted }: Props) {
  "use no memo"; // reads the mutable catalog db, which the React Compiler cannot track
  const a = attribute;
  // handlers edit the live db record (not the prop)
  const live = () => attr(attribute.id) ?? attribute;
  const [previewSel, setPreviewSel] = useState<Record<string, string>>({});
  const [nv, setNv] = useState("");
  const [nvHex, setNvHex] = useState("#c98a1b");
  const [nvError, setNvError] = useState("");
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [moveBtns] = useState(() => new Map<string, HTMLButtonElement>());
  const focusReq = useRef<{ i: number; dir: number } | null>(null);
  const nvRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    const r = focusReq.current;
    if (!r) return;
    focusReq.current = null;
    const m = moveBtns;
    const el = m.get(`${r.i}:${r.dir}`);
    if (el && !el.disabled) { el.focus(); return; }
    [...m.entries()].find(([k, b]) => k.startsWith(`${r.i}:`) && !b.disabled)?.[1].focus();
  });

  const u = usage(a);
  const tone = toneOf(a);
  const users = u.products.map((id) => getProduct(id)).filter((p): p is NonNullable<typeof p> => !!p);

  const done = () => persist();

  const rename = (name: string) => {
    const a = live();
    const n = name.trim();
    if (n.length < 2 || db.attributes.some((x) => x.id !== a.id && x.name.toLowerCase() === n.toLowerCase())) {
      toast(n.length < 2 ? "Give the attribute a name." : `An attribute called “${n}” already exists.`, "warning");
      return false;
    }
    a.name = n; done(); toast("Name updated", "info"); refresh();
    return true;
  };

  const setType = (t: string) => {
    const a = live();
    a.type = t;
    if (t === "swatch") a.values.forEach((v) => { if (!v.hex) v.hex = "#9ca3af"; });
    done(); toast(`Now shown as ${TYPES[t][0].toLowerCase()}`, "info"); refresh();
  };

  const setFlag = (k: (typeof FLAGS)[number][0], on: boolean) => {
    const a = live();
    a[k] = on; done();
    toast(`${FLAGS.find((f) => f[0] === k)?.[1]}: ${on ? "on" : "off"}`, "info"); refresh();
  };

  const renameValue = (i: number, text: string) => {
    const a = live();
    const v = a.values[i], label = text.trim();
    if (!label) { toast("A value needs a name.", "warning"); return false; }
    if (a.values.some((x, j) => j !== i && x.label.toLowerCase() === label.toLowerCase())) { toast(`“${label}” already exists.`, "warning"); return false; }
    if (label !== v.label) {
      const key = optKey(a.id), n = valueUse(a, v.label);
      db.variants.forEach((x) => { if (x.options[key] === v.label) x.options[key] = label; });
      if (previewSel[a.id] === v.label) setPreviewSel({ ...previewSel, [a.id]: label });
      v.label = label; done();
      toast(n ? `Renamed. ${plural(n, "variant")} updated too.` : "Value renamed", "info"); refresh();
    }
    return true;
  };

  const move = (i: number, dir: number) => {
    const a = live();
    const j = i + dir;
    if (j < 0 || j >= a.values.length) return;
    a.values.splice(j, 0, ...a.values.splice(i, 1)); done();
    focusReq.current = { i: j, dir };
    refresh();
  };

  const removeValue = (i: number) => {
    const a = live();
    const v = a.values[i], n = valueUse(a, v.label);
    if (n) { toast(`“${v.label}” is used by ${plural(n, "variant")}. Remove those variants first.`, "warning"); return; }
    a.values.splice(i, 1); done(); toast(`“${v.label}” removed`, "info"); refresh();
  };

  const deleteAttr = async () => {
    if (u.variants) { toast(`“${a.name}” drives ${plural(u.variants, "variant")} on ${plural(u.products.length, "product")}. Remove those variants first.`, "warning"); return; }
    if (!(await confirmBox({ title: `Delete “${a.name}”?`, message: `Its ${plural(a.values.length, "value")} will be removed.`, confirm: "Delete attribute" }))) return;
    removeAttribute(a.id);
    done(); toast(`“${a.name}” deleted`, "danger"); onDeleted();
  };

  const sortAz = () => {
    const a = live();
    a.values.sort((x, y) => x.label.localeCompare(y.label, undefined, { numeric: true })); done(); refresh(); toast("Values sorted A–Z", "info");
  };

  const setHex = (id: string, hex: string) => {
    const v = live().values.find((x) => x.id === id);
    if (v) { v.hex = hex; done(); refresh(); }
  };

  const submitValue = (e: FormEvent) => {
    const a = live();
    e.preventDefault();
    const labels = parseValues(nv);
    if (!labels.length) { setNvError("Type a value to add."); nvRef.current?.focus(); return; }
    const r = addValues(a, labels, a.type === "swatch" ? nvHex : undefined);
    if (!r.added) { setNvError(labels.length === 1 ? `“${labels[0]}” already exists.` : "Those values already exist."); nvRef.current?.focus(); return; }
    done(); toast(`${plural(r.added, "value")} added${r.skipped ? `, ${r.skipped} duplicate skipped` : ""}`);
    setNv(""); refresh(); nvRef.current?.focus();
  };

  const drop = (to: number) => {
    const a = live();
    if (dragFrom !== null && to !== dragFrom) { a.values.splice(to, 0, ...a.values.splice(dragFrom, 1)); done(); toast("Order updated", "info"); }
    setDragFrom(null); setOver(null); refresh();
  };

  return (
    <>
      <section className={`oc rise tone-${tone} p-5 sm:p-6`} aria-label={`${a.name} attribute`}>
        <div className="flex flex-wrap items-start gap-4">
          <span className="oc-ico !size-14 !text-2xl"><i className={`ti ${a.icon}`} /></span>
          <div className="min-w-[min(100%,14rem)] flex-1" data-field>
            <label className="sr-only" htmlFor="a-name">Attribute name</label>
            <CommitInput key={a.id} id="a-name" className="fld max-w-md !border-transparent !bg-transparent !px-2 !text-lg !font-extrabold hover:!border-line" value={a.name} maxLength={30} onCommit={rename} />
            <p className="mt-1 px-2 text-[11px] text-muted">Key <code className="rounded bg-surface-2 px-1">{optKey(a.id)}</code> · {plural(a.values.length, "value")} · used in {plural(u.products.length, "product")} ({plural(u.variants, "variant")})</p>
          </div>
          <div className="seg" role="group" aria-label="How shoppers choose">
            {Object.entries(TYPES).map(([k, [label, icon]]) => (
              <button key={k} type="button" aria-pressed={a.type === k} className={`${a.type === k ? "is-active" : ""} !inline-flex items-center gap-1.5`} onClick={() => setType(k)}><i className={`ti ${icon}`} />{label}</button>
            ))}
          </div>
          <button type="button" className="btn-soft !text-[#c4402a]" onClick={deleteAttr}><i className="ti ti-trash" />Delete</button>
        </div>
        <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {FLAGS.map(([k, label, hint, icon]) => (
            <li key={k} className="flex items-center gap-3 rounded-2xl border border-line p-3">
              <span className="oc-ico !size-9 !text-base"><i className={`ti ${icon}`} /></span>
              <div className="min-w-0 flex-1"><p className="text-xs font-bold text-ink">{label}</p><p className="text-[11px] text-muted">{hint}</p></div>
              <Switch checked={a[k]} onChange={(on) => setFlag(k, on)} label={label} />
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold text-ink">Values</h3>
          <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={sortAz}><i className="ti ti-sort-a-z" />Sort A–Z</button>
        </div>
        <ul id="values" className="mt-3 grid gap-2 sm:grid-cols-2 2xl:grid-cols-3" aria-label={`${a.name} values`}>
          {a.values.length === 0 && <li className="col-span-full rounded-2xl border border-dashed border-line p-6 text-center text-xs text-muted">No values yet. Add the first one below.</li>}
          {a.values.map((v, i) => {
            const n = valueUse(a, v.label);
            return (
              <li key={v.id} className={`group flex items-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-1.5 transition ${dragFrom === i ? "is-dragging" : ""} ${over === i && dragFrom !== i ? "drag-over" : ""}`}
                onDragOver={(e) => { if (dragFrom === null) return; e.preventDefault(); setOver(i); }}
                onDrop={(e) => { if (dragFrom === null) return; e.preventDefault(); drop(i); }}>
                <span className="grid size-6 shrink-0 cursor-grab place-items-center text-muted" draggable title="Drag to reorder" aria-hidden="true"
                  onDragStart={(e) => {
                    const li = e.currentTarget.closest("li");
                    e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i));
                    if (li) e.dataTransfer.setDragImage(li, 14, 14);
                    requestAnimationFrame(() => setDragFrom(i));
                  }}
                  onDragEnd={() => { setDragFrom(null); setOver(null); }}><i className="ti ti-grip-vertical" /></span>
                {a.type === "swatch" && <ColorPick value={v.hex || "#9ca3af"} label={`Color for ${v.label}`} onCommit={(hex) => setHex(v.id, hex)} />}
                <CommitInput className="vinput" value={v.label} maxLength={30} aria-label="Value name" onCommit={(t) => renameValue(i, t)} />
                {n > 0 && <span className="chip chip-sky !px-1.5" title={`Used by ${plural(n, "variant")}`}>{n}</span>}
                <span className="flex opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100">
                  {[-1, 1].map((dir) => (
                    <button key={dir} type="button" className="ibtn !size-7" aria-label={`Move ${v.label} ${dir < 0 ? "earlier" : "later"}`} disabled={dir < 0 ? i === 0 : i === a.values.length - 1} onClick={() => move(i, dir)}
                      ref={(el) => { if (el) moveBtns.set(`${i}:${dir}`, el); else moveBtns.delete(`${i}:${dir}`); }}>
                      <i className={`ti ${dir < 0 ? "ti-chevron-up" : "ti-chevron-down"}`} />
                    </button>
                  ))}
                </span>
                <button type="button" className="ibtn is-danger !size-7" aria-label={`Delete ${v.label}`} onClick={() => removeValue(i)}><i className="ti ti-x" /></button>
              </li>
            );
          })}
        </ul>
        <form className="mt-4 flex flex-wrap items-start gap-2" onSubmit={submitValue} noValidate>
          {a.type === "swatch" && <input type="color" className="cpick mt-1.5 !size-8" value={nvHex} onChange={(e) => setNvHex(e.target.value)} aria-label="Color for the new value" />}
          <div data-field className="min-w-[14rem] flex-1">
            <label className="sr-only" htmlFor="nv-label">New value</label>
            <input ref={nvRef} id="nv-label" className={`fld ${nvError ? "is-invalid" : ""}`} maxLength={60} placeholder="Add a value, or paste a comma-separated list…" autoComplete="off" value={nv} onChange={(e) => { setNv(e.target.value); setNvError(""); }} />
            {nvError && <p className="fld-error" role="alert">{nvError}</p>}
          </div>
          <button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2.5"><i className="ti ti-plus" />Add</button>
        </form>
      </section>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="oc rise rise-1 p-5" aria-labelledby="pv-title">
          <div className="oc-head"><div><h2 id="pv-title" className="oc-title">Storefront preview</h2><p className="text-[11px] text-muted">How the picker looks to shoppers</p></div><span className="chip chip-muted">{TYPES[a.type][0]}</span></div>
          <div className="mt-4"><Preview a={a} sel={previewSel} setSel={(label) => setPreviewSel({ ...previewSel, [a.id]: label })} /></div>
          {!a.visible && <p className="mt-3 rounded-xl bg-warning/10 p-2.5 text-[11px] text-warning"><i className="ti ti-eye-off mr-1" />Hidden on product pages right now.</p>}
        </section>
        <section className="oc rise rise-2 p-5" aria-labelledby="use-title">
          <div className="oc-head"><div><h2 id="use-title" className="oc-title">Used by</h2><p className="text-[11px] text-muted">Products with variants on this option</p></div><span className={`chip ${users.length ? "chip-up" : "chip-muted"}`}>{users.length}</span></div>
          <ul className="mt-4 space-y-2">
            {users.slice(0, 5).map((p) => (
              <li key={p.id}>
                <Link to={`${all_routes.productVariants}?product=${p.id}`} className={`li-row tone-${p.tone}`}>
                  <Thumb image={p.image} tone={p.tone} icon={p.icon} size="2.4rem" />
                  <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{p.name}</p><p className="text-[11px] text-muted">{plural(db.variants.filter((v) => v.productId === p.id).length, "variant")}</p></div>
                  <i className="ti ti-chevron-right text-muted" />
                </Link>
              </li>
            ))}
            {users.length === 0 && <li className="rounded-2xl border border-dashed border-line p-6 text-center text-xs text-muted">No product uses this attribute yet. Turn on variants from Add Product.</li>}
          </ul>
          {users.length > 5 && <p className="mt-2 text-center text-[11px] text-muted">+{users.length - 5} more</p>}
        </section>
      </div>
    </>
  );
}
