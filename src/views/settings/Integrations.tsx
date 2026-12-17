"use no memo";
/* Integrations (`integrations` in `M_modules_pages_settings`): category tabs with counts, search, status filter and a
   card grid. Connect / Configure opens the key dialog (API key, environment, webhook, sync); Disconnect confirms and
   clears the key. Rows live in the mstore collection "integrations". */
import { useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Dialog as PrimeDialog } from "primereact/dialog";
import { CustomPage, FieldControl, Pill, focusFirstError, toRaw, toast, useRevision, validateFields, type FieldErrors, type RawValues } from "@/components/engine";
import { confirmBox } from "@/components/prime/ConfirmBox";
import FldSelect from "@/components/prime/FldSelect";
import Empty from "@/components/ui/Empty";
import { persist } from "@/core/data/mstore";
import { ago as agoFmt } from "@/utils/format";
import { CATS, G, integrations, type Integration } from "./shared/integrations";
import { F, S, W, urlOk } from "./shared/fields";

function Logo({ r }: { r: Integration }) {
  const [a, b] = G[r.grad];
  const style = { "--s": "3rem", "--bg": `linear-gradient(135deg,${a},${b})`, "--glow": `${a}66` } as CSSProperties;
  return <span className="brand-logo" style={style}>{r.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>;
}

const confFields = (r: Integration) => [
  F("apiKey", "API key", "password", { required: true, hint: "Find it in your " + r.name + " dashboard under API settings.", validate: (v) => (v && String(v).length < 8 ? "API key looks too short (min. 8 characters)." : "") }),
  S("env", "Environment", [["live", "Live"], ["sandbox", "Sandbox"]]),
  F("webhook", "Webhook URL", "url", { placeholder: "https://", validate: urlOk }),
  W("sync", "Sync data automatically", { hint: "Push orders and customers every 15 minutes." }),
];

function ConfDialog({ r, visible, onClose, onSaved }: { r: Integration; visible: boolean; onClose: () => void; onSaved: () => void }) {
  const fields = confFields(r);
  const [raw, setRaw] = useState<RawValues>(() => toRaw(fields, r));
  const [errors, setErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const set = (name: string, v: string | boolean) => {
    setRaw((x) => ({ ...x, [name]: v }));
    if (errors[name]) setErrors((e) => { const n = { ...e }; delete n[name]; return n; });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateFields(fields, raw);
    setErrors(res.errors);
    if (!res.ok) { focusFirstError(formRef.current); return; }
    const was = r.connected;
    Object.assign(r, res.vals, { connected: true, connectedAt: was ? r.connectedAt : new Date().toISOString() });
    persist("integrations");
    onClose();
    toast(was ? `${r.name} settings saved` : `${r.name} connected`);
    onSaved();
  };
  return (
    <PrimeDialog
      unstyled visible={visible} onHide={onClose} showHeader={false} modal dismissableMask draggable={false} resizable={false}
      transitionOptions={{ timeout: 250 }}
      onShow={() => formRef.current?.querySelector<HTMLElement>("input")?.focus()}
      pt={{ root: { className: "dlg", id: "ig-dlg" } as never, mask: { className: "dlg-mask" }, content: { className: "contents" } }}
    >
      <form ref={formRef} className="dlg-panel" noValidate onSubmit={submit} style={{ width: "min(32rem,calc(100vw - 1.5rem))" }}>
        <div className="dlg-head">
          <Logo r={r} />
          <div className="min-w-0 flex-1">
            <p className="text-base font-extrabold text-ink">{r.connected ? "Configure" : "Connect"} {r.name}</p>
            <p className="text-xs text-muted">{r.category} integration</p>
          </div>
          <button type="button" className="ibtn" aria-label="Close" onClick={onClose}><i className="ti ti-x" /></button>
        </div>
        <div className="dlg-body">
          <div className="grid gap-4">
            {fields.map((f, i) => <FieldControl key={f.name} field={f} id={`ig-f${i}`} value={raw[f.name]} error={errors[f.name]} onChange={(v) => set(f.name, v)} />)}
          </div>
        </div>
        <div className="dlg-foot">
          <button type="button" className="btn-soft" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2"><i className="ti ti-check" />{r.connected ? "Save changes" : "Connect"}</button>
        </div>
      </form>
    </PrimeDialog>
  );
}

export default function Integrations() {
  const [, bump] = useRevision();
  const rows = integrations();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<{ r: Integration; n: number; shown: boolean } | null>(null);
  const opens = useRef(0);

  const needle = q.trim().toLowerCase();
  const match = (r: Integration) => (cat === "all" || r.category === cat) && (!status || (status === "on") === r.connected) && (!needle || (r.name + " " + r.category + " " + r.desc).toLowerCase().includes(needle));
  const list = rows.filter(match);

  const disconnect = async (r: Integration) => {
    if (!(await confirmBox({ title: `Disconnect ${r.name}?`, message: "Syncing stops and the saved API key is removed.", confirm: "Disconnect", icon: "ti-plug-x" }))) return;
    Object.assign(r, { connected: false, apiKey: "", connectedAt: null });
    persist("integrations");
    toast(`${r.name} disconnected`, "warning");
    bump();
  };
  const conf = (r: Integration) => setOpen({ r, n: ++opens.current, shown: true });

  return (
    <CustomPage group="settings" current="integrations" title="Integrations" icon="ti-plug-connected" desc="Connect payment, shipping, analytics, marketing and accounting tools. Keys are stored only in this browser.">
      <section className="oc rise">
        <div className="space-y-3 p-4 sm:p-5">
          <div id="ig-tabs" className="tabs -ml-1" role="tablist" aria-label="Category">
            {[["all", "All"], ...CATS.map((c) => [c, c])].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={cat === k} data-cat={k} className={cat === k ? "is-active" : ""} onClick={() => setCat(k)}>
                {l}<b>{rows.filter((r) => k === "all" || r.category === k).length}</b>
              </button>
            ))}
          </div>
          <div className="tb">
            <div className="sfld"><i className="ti ti-search" /><input id="ig-q" type="search" className="fld" placeholder="Search integrations…" aria-label="Search integrations" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <FldSelect id="ig-status" className="fld fld-sm !w-auto" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              <option value="on">Connected</option>
              <option value="off">Not connected</option>
            </FldSelect>
            <span id="ig-note" className="ml-auto text-xs text-muted" aria-live="polite">{`${rows.filter((r) => r.connected).length} of ${rows.length} connected`}</span>
          </div>
        </div>
      </section>
      <div id="ig-grid" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.length ? list.map((r) => (
          <article key={r.id} className="oc p-5" data-id={r.id}>
            <div className="flex items-start gap-3.5">
              <Logo r={r} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><h3 className="truncate text-sm font-extrabold text-ink">{r.name}</h3><Pill label={r.connected ? "connected" : "not-connected"} /></div>
                <p className="text-[11px] font-semibold text-muted">{r.category}</p>
              </div>
            </div>
            <p className="mt-3 min-h-[2.5rem] text-xs leading-relaxed text-muted">{r.desc}</p>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
              {r.connected ? (
                <>
                  <span className="text-[11px] text-muted">{r.env === "live" ? "Live" : "Sandbox"} · connected {agoFmt(r.connectedAt as string)}</span>
                  <div className="flex gap-1">
                    <button type="button" className="btn-soft !px-2.5 !py-1.5" data-conf={r.id} onClick={() => conf(r)}><i className="ti ti-adjustments" />Configure</button>
                    <button type="button" className="ibtn is-danger" data-off={r.id} aria-label={`Disconnect ${r.name}`} title="Disconnect" onClick={() => void disconnect(r)}><i className="ti ti-plug-x" /></button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-[11px] text-muted">Needs an API key</span>
                  <button type="button" className="btn-primary !rounded-xl !px-3 !py-1.5 text-xs" data-conf={r.id} onClick={() => conf(r)}><i className="ti ti-plug" />Connect</button>
                </>
              )}
            </div>
          </article>
        )) : (
          <div className="oc col-span-full"><Empty icon="ti-plug-off" title="No integrations found" text="Try a different search or category." /></div>
        )}
      </div>
      {open && <ConfDialog key={open.n} r={open.r} visible={open.shown} onClose={() => setOpen((o) => (o ? { ...o, shown: false } : o))} onSaved={bump} />}
    </CustomPage>
  );
}
