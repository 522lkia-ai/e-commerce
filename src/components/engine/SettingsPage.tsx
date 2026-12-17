"use no memo";
/**
 * SettingsPage: React port of the module engine's settingsPage(cfg).
 * Sections of fields in `oc` cards (`#sform`), a sticky save bar ("All changes saved." / "You have unsaved changes."),
 * Discard and Save (both disabled until something changes), validation with the shared field rules
 * ("Please fix the highlighted fields." toast), "<title> saved" toast, and a guard against leaving with unsaved changes
 * (beforeunload, plus a confirm before in-app link navigation, which the multi-page original got from beforeunload).
 * Data: `settings(cfg.key, defaults)` (live object; defaults come from the fields) and `persistSettings(cfg.key)`.
 *
 *   const cfg: SettingsConfig = {
 *     group: "store", current: "storeProfile", key: "store-profile", title: "Store Profile", icon: "ti-building-store", desc: "…",
 *     sections: [{ title: "Business details", desc: "…", icon: "ti-building-store", tone: "gold", fields: [
 *       { name: "name", label: "Business name", required: true, default: "Dreams POS Retail", max: 60 },
 *       { name: "country", label: "Country", type: "select", options: ["India", "UAE"], default: "India" },
 *       { name: "cod", label: "Cash on delivery", type: "switch", hint: "…", default: true },
 *     ] }],
 *     onSave?: (store) => {…},
 *   };
 *   export default function StoreProfile() { return <SettingsPage cfg={cfg} />; }
 *
 * Control ids follow the template (`sf-<section>-<field>`), so the markup matches the converted HTML pages.
 * `children` render after the form (inside #body) for page-specific extras.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { persistSettings, settings } from "@/core/data/mstore";
import EngineShell from "./EngineShell";
import { FieldControl } from "./fields";
import { focusFirstError, toRaw, validateFields, type FieldErrors, type RawValues } from "./formLogic";
import { toast } from "./util";
import type { SettingsConfig, Values } from "./types";

export default function SettingsPage({ cfg, children }: { cfg: SettingsConfig; children?: ReactNode }) {
  const all = cfg.sections.flatMap((s) => s.fields);
  const defaults: Values = Object.fromEntries(all.map((f) => [f.name, f.default ?? (f.type === "switch" ? false : "")]));
  const store = settings<Values>(cfg.key, defaults);
  const [raw, setRaw] = useState<RawValues>(() => toRaw(all, store));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const navigate = useNavigate();

  const set = (name: string, v: string | boolean) => {
    setRaw((r) => ({ ...r, [name]: v }));
    if (errors[name]) setErrors((e) => { const n = { ...e }; delete n[name]; return n; });
    setDirty(true);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateFields(all, raw);
    setErrors(res.errors);
    if (!res.ok) { focusFirstError(formRef.current); toast("Please fix the highlighted fields.", "warning"); return; }
    Object.assign(store, res.vals);
    cfg.onSave?.(store);
    if (!persistSettings(cfg.key)) { toast("Browser storage is full.", "danger"); return; }
    setRaw(toRaw(all, store));
    setDirty(false);
    toast(`${cfg.title} saved`);
  };
  const discard = () => {
    setRaw(toRaw(all, store));
    setErrors({});
    setDirty(false);
    toast("Changes discarded", "info");
  };

  /* leave guards */
  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== location.origin) return;
      const to = a.pathname + a.search + a.hash;
      if (to === location.pathname + location.search + location.hash) return;
      e.preventDefault();
      e.stopPropagation();
      void confirmBox({ title: "Leave this page?", message: "You have unsaved changes. They will be lost if you leave now.", confirm: "Leave", tone: "warning", icon: "ti-alert-triangle" })
        .then((ok) => { if (ok) { setDirty(false); const base = import.meta.env.BASE_URL.replace(/\/$/, ""); navigate(base && to.startsWith(base) ? to.slice(base.length) || "/" : to); } });
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => { window.removeEventListener("beforeunload", onUnload); document.removeEventListener("click", onClick, true); };
  }, [dirty, navigate]);

  return (
    <EngineShell group={cfg.group} current={cfg.current} title={cfg.title} desc={cfg.desc} icon={cfg.icon} actions={cfg.heroActions}>
      <form ref={formRef} id="sform" className="space-y-5" noValidate autoComplete="off" onSubmit={submit}>
        {cfg.sections.map((s, si) => (
          <section key={s.title} className="oc rise p-5 sm:p-6" aria-labelledby={`sec-${si}`}>
            <div className="section-head">
              <span className={`oc-ico tone-${s.tone || "gold"} !size-10`}><i className={`ti ${s.icon || "ti-settings"}`} /></span>
              <div>
                <h2 id={`sec-${si}`} className="oc-title">{s.title}</h2>
                {s.desc && <p className="text-[11px] text-muted">{s.desc}</p>}
              </div>
            </div>
            <div className={`mt-5 grid gap-4 ${s.cols === 1 ? "" : "sm:grid-cols-2"}`}>
              {s.fields.map((f, fi) => <FieldControl key={f.name} field={f} id={`sf-${si}-${fi}`} value={raw[f.name]} error={errors[f.name]} onChange={(v) => set(f.name, v)} />)}
            </div>
          </section>
        ))}
        <div className="savebar">
          <p className="flex items-center gap-2 text-xs text-muted"><span className="live-dot" aria-hidden="true" /><span id="snote">{dirty ? "You have unsaved changes." : "All changes saved."}</span></p>
          <div className="flex gap-2">
            <button type="button" className="btn-soft" id="sreset" disabled={!dirty} onClick={discard}><i className="ti ti-arrow-back-up" />Discard</button>
            <button type="submit" className="btn-primary btn-lg !rounded-xl font-bold" id="ssave" disabled={!dirty}><i className="ti ti-device-floppy" />Save changes</button>
          </div>
        </div>
      </form>
      {children}
    </EngineShell>
  );
}
