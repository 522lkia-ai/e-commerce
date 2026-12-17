"use no memo";
/**
 * SettingsForm: React port of the local `settingsForm` in `M_modules_pages_settings` (Email, SEO and System pages):
 * the engine settings form plus live previews (`extra(vals)` per section, fed with the current unsaved values),
 * hero actions that get a context ({ store, values(), validate(names?) }) and extra cards after the form (`after`).
 * Same save bar, validation, "<title> saved" / "Changes discarded" toasts and leave guards as the engine's SettingsPage
 * (beforeunload, plus the approved in-app confirm before leaving with unsaved changes).
 * Sections render with the original's 50 ms rise stagger; the grid is always two columns from `sm`.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import ModuleHero from "@/components/module/ModuleHero";
import { IconTile } from "@/components/ui/Person";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { FieldControl, focusFirstError, readFields, toRaw, toast, validateFields, type FieldErrors, type RawValues } from "@/components/engine";
import type { Field, SettingsSection, ShellProps, Values } from "@/components/engine";
import { persistSettings, settings } from "@/core/data/mstore";

export interface FormCtx {
  /** Live settings object (saved values). */
  store: Values;
  /** Current (unsaved) typed values of every field. */
  values: () => Values;
  /** Validates the named fields (all when omitted), shows their errors (others are cleared) and focuses the first one. */
  validate: (names?: string[]) => { ok: boolean; vals: Values };
}

export interface FormSection extends SettingsSection {
  /** Rendered under the section's field grid (`<div class="mt-5">`), with the current values. */
  extra?: (vals: Values) => ReactNode;
}

export interface FormHeroAction {
  id: string;
  label: string;
  icon: string;
  disabled?: boolean;
  run: (ctx: FormCtx) => void;
}

export interface SettingsFormConfig extends ShellProps {
  key: string;
  sections: FormSection[];
  heroActions?: FormHeroAction[];
}

export default function SettingsForm({ cfg, after }: { cfg: SettingsFormConfig; after?: ReactNode }) {
  const all: Field[] = cfg.sections.flatMap((s) => s.fields);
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

  const ctx: FormCtx = {
    store,
    values: () => readFields(all, raw),
    validate: (names) => {
      const res = validateFields(names ? all.filter((f) => names.includes(f.name)) : all, raw);
      setErrors(res.errors);
      if (!res.ok) focusFirstError(formRef.current);
      return { ok: res.ok, vals: res.vals };
    },
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateFields(all, raw);
    setErrors(res.errors);
    if (!res.ok) { focusFirstError(formRef.current); toast("Please fix the highlighted fields.", "warning"); return; }
    Object.assign(store, res.vals);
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

  /* leave guards (same as the engine's SettingsPage) */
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

  const live = readFields(all, raw);
  const actions = cfg.heroActions || [];

  return (
    <div id="app" className="space-y-5">
      <ModuleHero
        group={cfg.group} current={cfg.current} title={cfg.title} description={cfg.desc} icon={cfg.icon || "ti-settings"}
        actions={actions.length ? actions.map((a) => (
          <button key={a.id} type="button" id={`act-${a.id}`} className="btn-soft" disabled={a.disabled} onClick={() => a.run(ctx)}><i className={`ti ${a.icon}`} />{a.label}</button>
        )) : undefined}
      />
      <div id="body" className="space-y-5">
        <form ref={formRef} id="sform" className="space-y-5" noValidate autoComplete="off" onSubmit={submit}>
          {cfg.sections.map((s, si) => (
            <section key={s.title} className="oc rise p-5 sm:p-6" style={{ animationDelay: `${si * 50}ms` }} aria-labelledby={`sec-${si}`}>
              <div className="section-head">
                <IconTile icon={s.icon || "ti-settings"} tone={s.tone || "gold"} size="2.5rem" />
                <div>
                  <h2 id={`sec-${si}`} className="oc-title">{s.title}</h2>
                  {s.desc && <p className="text-[11px] text-muted">{s.desc}</p>}
                </div>
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {s.fields.map((f, fi) => <FieldControl key={f.name} field={f} id={`sf-${si}-${fi}`} value={raw[f.name]} error={errors[f.name]} onChange={(v) => set(f.name, v)} />)}
              </div>
              {s.extra && <div className="mt-5">{s.extra(live)}</div>}
            </section>
          ))}
          <div className="savebar">
            <p className="flex items-center gap-2 text-xs text-muted"><span className="live-dot" aria-hidden="true" /><span id="snote" aria-live="polite">{dirty ? "You have unsaved changes." : "All changes saved."}</span></p>
            <div className="flex gap-2">
              <button type="button" className="btn-soft" id="sreset" disabled={!dirty} onClick={discard}><i className="ti ti-arrow-back-up" />Discard</button>
              <button type="submit" className="btn-primary btn-lg !rounded-xl font-bold" id="ssave" disabled={!dirty}><i className="ti ti-device-floppy" />Save changes</button>
            </div>
          </div>
        </form>
        {after}
      </div>
    </div>
  );
}
