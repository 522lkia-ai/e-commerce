"use no memo";
import { useState, type FormEvent } from "react";
import { methodName } from "@/components/shop";
import ModuleHero from "@/components/module/ModuleHero";
import Empty from "@/components/ui/Empty";
import FormField from "@/components/ui/FormField";
import KpiCards from "@/components/ui/KpiCards";
import Switch from "@/components/ui/Switch";
import FldSelect from "@/components/prime/FldSelect";
import { notify } from "@/core/ui/feedback";
import { STATES, commit, db, shipMethod, zone, zoneOfState } from "@/core/data/shop";
import { useShop } from "@/hooks/useShop";
import { money, pct, plural } from "@/utils/format";
import { etaText } from "./shared/helpers";

type Rate = "base" | "perKg" | "freeOver";
const KEYS: Rate[] = ["base", "perKg", "freeOver"];
const money2 = (n: number) => "₹" + (Math.round(n * 100) / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const S = () => db.settings.ship ?? (db.settings.ship = { fuelPct: 0, codFee: 0, handling: 0, roundUp: false, defaultWeight: 1 });

/** Delivery Charges (/delivery-charges): editable rate card, surcharges and a charge calculator. */
export default function DeliveryCharges() {
  useShop();
  const s = S();
  /* rate card: raw cell text typed but not yet saved (key = `${chargeId}:${rate}`) */
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  /* surcharges form */
  const [sf, setSf] = useState({ fuel: String(s.fuelPct), cod: String(s.codFee), handling: String(s.handling), weight: String(s.defaultWeight), round: !!s.roundUp });
  const [sErr, setSErr] = useState<Record<string, string>>({});
  /* calculator */
  const [cDest, setCDest] = useState("Maharashtra");
  const [cMethod, setCMethod] = useState("standard");
  const [cWeight, setCWeight] = useState(String(s.defaultWeight));
  const [cCart, setCCart] = useState("1500");
  const [cCod, setCCod] = useState(false);

  /* ---- KPIs ---- */
  const paid = db.orders.filter((o) => o.ship.method !== "pickup" && o.channel !== "pos"), withFee = paid.filter((o) => o.shipFee > 0);
  const avg = withFee.length ? withFee.reduce((t, o) => t + o.shipFee, 0) / withFee.length : 0;

  /* ---- rate card ---- */
  const groups = db.zones.map((z) => ({ z, list: db.charges.filter((c) => c.zoneId === z.id) })).filter((g) => g.list.length);
  const cellVal = (id: string, k: Rate, cur: number): number => {
    const raw = drafts[`${id}:${k}`];
    return raw == null ? cur : raw === "" ? cur : Math.max(0, Number(raw));
  };
  const dirtyIds = new Set(db.charges.filter((c) => KEYS.some((k) => cellVal(c.id, k, c[k]) !== c[k])).map((c) => c.id));
  const saveRates = () => {
    const n = dirtyIds.size;
    db.charges.forEach((c) => { if (dirtyIds.has(c.id)) KEYS.forEach((k) => { c[k] = cellVal(c.id, k, c[k]); }); });
    setDrafts({});
    commit();
    notify.success(`${plural(n, "rate")} updated`);
  };

  /* ---- surcharges ---- */
  const saveRules = (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    (["fuel", "cod", "handling", "weight"] as const).forEach((k) => {
      const raw = sf[k], v = Number(raw);
      const ok = raw !== "" && v >= 0 && (k !== "fuel" || v <= 50) && (k !== "weight" || v >= 0.1);
      if (!ok) errs[k] = k === "fuel" ? "Enter 0 to 50." : k === "weight" ? "Enter 0.1 or more." : "Enter 0 or more.";
    });
    setSErr(errs);
    const bad = Object.keys(errs)[0];
    if (bad) { document.getElementById("s-" + bad)?.focus(); return; }
    Object.assign(S(), { fuelPct: Number(sf.fuel), codFee: Number(sf.cod), handling: Number(sf.handling), defaultWeight: Number(sf.weight), roundUp: sf.round });
    commit();
    notify.success("Surcharges and rules saved");
  };
  const sInput = (k: "fuel" | "cod" | "handling" | "weight", step: string, min: string, pre?: string, suf?: string, max?: string) => (
    <div className="fld-group">
      {pre && <span className="fld-pre">{pre}</span>}
      <input id={"s-" + k} type="number" min={min} max={max} step={step} className={`fld tabular-nums ${pre ? "has-pre" : ""} ${suf ? "has-suf" : ""} ${sErr[k] ? "is-invalid" : ""}`} value={sf[k]}
        onChange={(e) => { setSf({ ...sf, [k]: e.target.value }); if (sErr[k]) setSErr({ ...sErr, [k]: "" }); }} />
      {suf && <span className="fld-suf">{suf}</span>}
    </div>
  );

  /* ---- calculator ---- */
  const calc = () => {
    const z = cDest === "LOCAL" ? zone("z-local") : zoneOfState(cDest), m = shipMethod(cMethod);
    const w = Math.max(0.1, Number(cWeight) || s.defaultWeight), cart = Math.max(0, Number(cCart) || 0);
    if (cMethod === "pickup") return <div className="sumrow is-total"><span>Store pickup</span><b>Free</b></div>;
    const rule = z && db.charges.find((c) => c.zoneId === z.id && c.methodId === cMethod);
    if (!rule || !z || !m || !z.methods.includes(cMethod) || z.status !== "active") {
      return (
        <p className="flex items-start gap-2 text-xs text-muted">
          <i className="ti ti-alert-triangle mt-0.5 text-base text-amber-600" />
          <span><b className="text-ink">{m ? m.name : "This method"}</b> is not offered in <b className="text-ink">{z ? z.name : "this area"}</b>{z && z.status !== "active" ? " (zone paused)" : ""}. Pick another method or destination.</span>
        </p>
      );
    }
    const extraKg = Math.max(0, Math.ceil(w) - 1), extra = rule.perKg * extraKg, pre = rule.base + extra, fuel = (pre * s.fuelPct) / 100;
    const free = rule.freeOver > 0 && cart >= rule.freeOver, codOk = cCod && z.cod && m.cod, codFee = codOk && !free ? s.codFee : 0, handling = free ? 0 : s.handling;
    let total = free ? 0 : pre + fuel + codFee + handling;
    if (s.roundUp) total = Math.ceil(total);
    const line = (l: string, v: string) => <div className="sumrow"><span>{l}</span><b className={free ? "!text-muted line-through" : ""}>{v}</b></div>;
    return (
      <>
        <div className="space-y-1.5">
          {line(`Base rate · ${z.name}`, money2(rule.base))}
          {line(`Extra weight (${extraKg} kg × ${money(rule.perKg)})`, money2(extra))}
          {line(`Fuel surcharge (${s.fuelPct}%)`, money2(fuel))}
          {cCod ? line("COD fee" + (codOk ? "" : " (not available here)"), codOk ? money2(s.codFee) : "—") : null}
          {s.handling ? line("Handling", money2(s.handling)) : null}
          <div className="sumrow is-total"><span>Customer pays</span><b>{free ? "Free" : money2(total)}</b></div>
        </div>
        <p className="mt-3 text-[11px] text-muted">
          {free ? <><i className="ti ti-gift" /> Free shipping applies at {money(rule.freeOver)} and above.</> : rule.freeOver ? `Add ${money(rule.freeOver - cart)} more to unlock free shipping.` : "This method has no free-shipping threshold."}{" "}
          Estimated delivery: {etaText({ etaMin: m.etaMin + z.etaAdd, etaMax: m.etaMax + z.etaAdd })}.
        </p>
      </>
    );
  };

  const n = dirtyIds.size;
  return (
    <div className="space-y-5">
      <ModuleHero
        group="shipping" current="deliveryCharges" title="Delivery Charges" groupTo="shippingMethods" icon="ti-coin-rupee"
        description="Rates per zone and method, plus fuel, COD and handling surcharges. Try the calculator to see what a customer would pay."
      />
      <KpiCards items={[
        { label: "Rate rules", value: db.charges.length, icon: "ti-table", tone: "gold", delta: `${db.zones.length} zones`, deltaTone: "chip-sky", trend: [10, 12, 12, 14, 15, 16, db.charges.length], note: "Zone × method combinations" },
        { label: "Avg. charge paid", text: money(avg), icon: "ti-coin-rupee", tone: "sky", trend: [64, 66, 70, 68, 72, 70, 74], note: "On orders that paid for shipping" },
        { label: "Free-shipping orders", value: pct(paid.length - withFee.length, paid.length), suffix: "%", icon: "ti-gift", tone: "sage", delta: plural(paid.length - withFee.length, "order"), trend: [40, 44, 43, 48, 50, 52, 55], note: "Delivered without a charge" },
        { label: "Surcharges", text: `${s.fuelPct}% fuel`, icon: "ti-gas-station", tone: "plum", delta: `COD ${money(s.codFee)}`, deltaTone: "chip-sky", note: s.handling ? `Handling ${money(s.handling)}` : "No handling fee" },
      ]} />

      <section className="oc rise rise-1" aria-labelledby="rc-title">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="oc-ico tone-gold"><i className="ti ti-table" /></span>
            <div><h2 id="rc-title" className="text-base font-extrabold text-ink">Rate card</h2><p className="text-xs text-muted">Base rate covers the first kg. Each extra kg adds the per-kg rate. Edit a cell and save.</p></div>
          </div>
          <p id="rc-note" className="text-xs text-muted" aria-live="polite">{plural(db.charges.length, "rule")}</p>
        </div>
        <div id="rates" className="overflow-x-auto">
          {!groups.length ? <Empty icon="ti-table-off" title="No rate rules" text="Add zones and shipping methods first." /> : (
            <table className="tbl min-w-[40rem]">
              <thead><tr><th scope="col" className="pl-5">Zone / method</th><th scope="col" className="num">Base rate (₹)</th><th scope="col" className="num">Per extra kg (₹)</th><th scope="col" className="num">Free over (₹)</th></tr></thead>
              <tbody>
                {groups.map(({ z, list }) => [
                  <tr key={z.id}><td colSpan={4} className="!py-2 pl-5 text-[11px] font-bold uppercase tracking-wider text-muted" style={{ background: "color-mix(in srgb,var(--surface-2) 70%,var(--surface))" }}>{z.name} <span className="font-medium normal-case tracking-normal">· {z.status === "active" ? "active" : "inactive"}</span></td></tr>,
                  ...list.map((c) => (
                    <tr key={c.id} className={dirtyIds.has(c.id) ? "is-dirty" : ""} data-row={c.id}>
                      <td className="pl-5"><span className="inline-flex items-center gap-2 text-[13px] font-semibold text-ink"><i className={`ti ${shipMethod(c.methodId)?.icon || "ti-truck"} text-muted`} />{methodName(c.methodId)}</span></td>
                      {KEYS.map((k) => (
                        <td key={k} className="num">
                          <input type="number" min="0" step="1" className="cell-in" aria-label={`${k} for ${methodName(c.methodId)}`} data-ch={c.id} data-k={k}
                            value={drafts[`${c.id}:${k}`] ?? String(c[k])} onChange={(e) => setDrafts({ ...drafts, [`${c.id}:${k}`]: e.target.value })} />
                        </td>
                      ))}
                    </tr>
                  )),
                ])}
              </tbody>
            </table>
          )}
        </div>
        <div className="savebar m-4 sm:m-5" id="rc-bar" hidden={!n}>
          <p className="text-xs text-muted"><b id="rc-n" className="text-ink">{n}</b> unsaved changes</p>
          <div className="flex gap-2">
            <button type="button" className="btn-soft" id="rc-reset" onClick={() => { setDrafts({}); notify.info("Changes discarded"); }}>Discard</button>
            <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" id="rc-save" onClick={saveRates}><i className="ti ti-check" />Save changes</button>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="oc rise p-5" aria-labelledby="sr-title">
          <div className="flex items-center gap-3"><span className="oc-ico tone-plum"><i className="ti ti-adjustments" /></span><div><h2 id="sr-title" className="text-base font-extrabold text-ink">Surcharges &amp; rules</h2><p className="text-xs text-muted">Applied on top of the rate card.</p></div></div>
          <form id="sr-form" className="mt-4 grid gap-4 sm:grid-cols-2" noValidate onSubmit={saveRules}>
            <FormField label="Fuel surcharge" htmlFor="s-fuel" error={sErr.fuel}>{sInput("fuel", "0.1", "0", undefined, "%", "50")}</FormField>
            <FormField label="COD handling fee" htmlFor="s-cod" error={sErr.cod}>{sInput("cod", "1", "0", "₹")}</FormField>
            <FormField label="Packaging / handling fee" htmlFor="s-handling" error={sErr.handling}>{sInput("handling", "1", "0", "₹")}</FormField>
            <FormField label="Default parcel weight" htmlFor="s-weight" error={sErr.weight}>{sInput("weight", "0.1", "0.1", undefined, "kg")}</FormField>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3 sm:col-span-2">
              <div><b className="text-xs text-ink">Round charges up</b><p className="text-[11px] text-muted">Round the final shipping charge up to the next whole rupee.</p></div>
              <Switch checked={sf.round} label="Round charges up" onChange={(v) => setSf({ ...sf, round: v })} />
            </div>
            <div className="flex justify-end sm:col-span-2"><button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-check" />Save rules</button></div>
          </form>
        </section>

        <section className="oc rise rise-1 p-5" aria-labelledby="calc-title">
          <div className="flex items-center gap-3"><span className="oc-ico tone-sky"><i className="ti ti-calculator" /></span><div><h2 id="calc-title" className="text-base font-extrabold text-ink">Charge calculator</h2><p className="text-xs text-muted">Preview what a customer will pay for shipping.</p></div></div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <FormField label="Destination" htmlFor="c-dest">
              <FldSelect id="c-dest" className="fld" value={cDest} onChange={(e) => setCDest(e.target.value)}>
                <option value="LOCAL">Bengaluru (local)</option>
                {[...STATES].sort().map((x) => <option key={x} value={x}>{x}</option>)}
              </FldSelect>
            </FormField>
            <FormField label="Shipping method" htmlFor="c-method">
              <FldSelect id="c-method" className="fld" value={cMethod} onChange={(e) => setCMethod(e.target.value)}>
                {db.shipMethods.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </FldSelect>
            </FormField>
            <FormField label="Parcel weight" htmlFor="c-weight">
              <div className="fld-group"><input id="c-weight" type="number" min="0.1" step="0.1" className="fld tabular-nums has-suf" value={cWeight} onChange={(e) => setCWeight(e.target.value)} /><span className="fld-suf">kg</span></div>
            </FormField>
            <FormField label="Cart value" htmlFor="c-cart">
              <div className="fld-group"><span className="fld-pre">₹</span><input id="c-cart" type="number" min="0" step="1" className="fld tabular-nums has-pre" value={cCart} onChange={(e) => setCCart(e.target.value)} /></div>
            </FormField>
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3 sm:col-span-2"><b className="text-xs text-ink">Cash on delivery</b><Switch checked={cCod} label="Cash on delivery" onChange={setCCod} /></div>
          </div>
          <div id="c-out" className="mt-4 rounded-2xl border border-line bg-surface-2 p-4" aria-live="polite">{calc()}</div>
        </section>
      </div>
    </div>
  );
}
