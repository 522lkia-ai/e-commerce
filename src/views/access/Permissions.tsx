"use no memo";
/* Permissions (`permissionsPage` in `M_modules_pages_access`): role × module matrix of view/create/edit/delete switches,
   a coverage overview and a save bar. Changes are drafts until "Save permissions" (which also writes audit events);
   "Discard" restores the saved sets. ?role=ROLE-n preselects a role (from the Roles page). The Owner role is locked. */
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CellTitle, CustomPage, IconTile, toast, useRevision } from "@/components/engine";
import { persist } from "@/core/data/mstore";
import { ACTS, MODS, OWNER, auditRows, perms, permsOf, roles } from "./shared/data";

const key = (m: string, a: string) => m + "." + a;

function Sw({ on, dis, label, onChange }: { on: boolean; dis: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <label className="sw sw-sm">
      <input type="checkbox" role="switch" checked={on} disabled={dis} aria-label={label} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </label>
  );
}

export default function Permissions() {
  const [, bump] = useRevision();
  const [params] = useSearchParams();
  const [rs] = useState(() => roles().slice());
  const [draft] = useState<Record<string, Set<string>>>(() => Object.fromEntries(rs.map((r) => [r.id, new Set(permsOf(r.id))])));
  const [cur, setCur] = useState(() => { const asked = params.get("role"); return rs.some((r) => r.id === asked) ? (asked as string) : (rs[1] || rs[0]).id; });

  const saved = () => Object.fromEntries(rs.map((r) => [r.id, permsOf(r.id).slice().sort().join()]));
  const dirtyIds = () => { const s = saved(); return rs.filter((r) => [...draft[r.id]].sort().join() !== (s[r.id] || "")).map((r) => r.id); };
  const dirty = dirtyIds();

  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => { if (dirtyIds().length) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  });

  const role = rs.find((r) => r.id === cur) || rs[0];
  const set = draft[role.id];
  const locked = role.id === OWNER;

  function toggle(m: string, a: string, on: boolean) {
    const p = key(m, a);
    if (on) { set.add(p); if (a !== "view") set.add(key(m, "view")); }
    else { set.delete(p); if (a === "view") ACTS.forEach((x) => set.delete(key(m, x[0]))); }
    bump();
  }
  function toggleAll(m: string, on: boolean) { ACTS.forEach((a) => (on ? set.add(key(m, a[0])) : set.delete(key(m, a[0])))); bump(); }
  function reset() { rs.forEach((r) => { draft[r.id] = new Set(permsOf(r.id)); }); bump(); toast("Changes discarded", "info"); }
  function save() {
    const ids = dirtyIds(), p = perms(), log = auditRows();
    ids.forEach((id, i) => {
      const row = p.find((x) => x.id === id), before = row ? row.perms.length : 0, after = [...draft[id]];
      if (row) row.perms = after; else p.push({ id, perms: after });
      log.unshift({ id: "AUD-" + (5100 + log.length + i), event: "Role permissions changed", severity: "warning", entityType: "Role", entity: rs.find((r) => r.id === id)!.name, actor: "Vikram Singh", ip: "103.21.0.2", before: `${before} permissions`, after: `${after.length} permissions`, at: new Date().toISOString() });
    });
    const ok = Number(persist("role-perms")) & Number(persist("audit-logs"));
    toast(ok ? `Permissions saved for ${ids.length} role${ids.length > 1 ? "s" : ""}` : "Browser storage is full.", ok ? "success" : "danger");
    bump();
  }

  return (
    <CustomPage group="access" current="permissions" title="Permissions" icon="ti-lock-access" desc="Decide exactly what each role can view, create, edit and delete in every module.">
      <section className="oc rise p-4 sm:p-6" aria-labelledby="pm-title">
        <div className="oc-head"><div><h2 id="pm-title" className="oc-title">Permission matrix</h2><p className="text-[11px] text-muted">Pick a role, then switch access on or off per module. Create, edit and delete always include view.</p></div></div>
        <div id="pm-tabs" className="tabs -ml-1 mt-4" role="tablist" aria-label="Role">
          {rs.map((r) => (
            <button key={r.id} type="button" role="tab" aria-selected={r.id === cur} data-role={r.id} className={r.id === cur ? "is-active" : ""} onClick={() => setCur(r.id)}>
              {r.name}<b>{draft[r.id].size}</b>
            </button>
          ))}
        </div>
        <div id="pm-note" className="mt-3">
          {locked && <p className="flex items-center gap-2 rounded-2xl border border-line bg-surface-2 px-3 py-2.5 text-xs text-muted"><i className="ti ti-lock text-base text-primary" />The Owner role always has full access and can’t be edited.</p>}
        </div>
        <div id="pm-grid" className="mt-3 overflow-x-auto">
          <table className="tbl" style={{ minWidth: "36rem" }}>
            <caption className="sr-only">Permissions for {role.name}</caption>
            <thead><tr><th scope="col">Module</th><th scope="col" className="!text-center">Full access</th>{ACTS.map((a) => <th key={a[0]} scope="col" className="!text-center">{a[1]}</th>)}</tr></thead>
            <tbody>
              {MODS.map(([m, label, icon, sub]) => {
                const full = ACTS.every((a) => set.has(key(m, a[0])));
                return (
                  <tr key={m} data-m={m}>
                    <td><div className="flex items-center gap-3"><IconTile icon={icon} tone={role.tone} size="2.2rem" /><CellTitle title={label} sub={sub} /></div></td>
                    <td className="!text-center"><Sw on={full} dis={locked} label={`Full ${label} access for ${role.name}`} onChange={(on) => toggleAll(m, on)} /></td>
                    {ACTS.map((a) => <td key={a[0]} className="!text-center"><Sw on={set.has(key(m, a[0]))} dis={locked} label={`${a[1]} ${label} for ${role.name}`} onChange={(on) => toggle(m, a[0], on)} /></td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section className="oc rise rise-1 p-4 sm:p-6" aria-labelledby="cov-title">
        <div className="oc-head"><div><h2 id="cov-title" className="oc-title">Coverage by role</h2><p className="text-[11px] text-muted">Each dot is one action (view, create, edit, delete). Select a column to edit that role.</p></div></div>
        <div id="pm-cov" className="mt-4 overflow-x-auto">
          <table className="tbl" style={{ minWidth: `${12 + rs.length * 6}rem` }}>
            <thead><tr><th scope="col">Module</th>{rs.map((r) => <th key={r.id} scope="col" className="!text-center"><button type="button" data-role={r.id} className={`font-bold hover:text-primary ${r.id === cur ? "text-primary" : ""}`} onClick={() => setCur(r.id)}>{r.name}</button></th>)}</tr></thead>
            <tbody>
              {MODS.map(([m, label]) => (
                <tr key={m}>
                  <td className="text-[13px] font-semibold text-ink">{label}</td>
                  {rs.map((r) => (
                    <td key={r.id}>
                      <span className="flex justify-center gap-1" role="img" aria-label={ACTS.filter((a) => draft[r.id].has(key(m, a[0]))).map((a) => a[1]).join(", ") || "No access"}>
                        {ACTS.map((a) => <span key={a[0]} className="size-2 rounded-full" style={{ background: draft[r.id].has(key(m, a[0])) ? "var(--color-primary)" : "var(--line)" }} />)}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="savebar">
        <p className="flex items-center gap-2 text-xs text-muted"><span className="live-dot" aria-hidden="true" /><span id="pm-snote" aria-live="polite">{dirty.length ? `Unsaved changes in ${dirty.length} role${dirty.length > 1 ? "s" : ""}.` : "All changes saved."}</span></p>
        <div className="flex gap-2">
          <button type="button" className="btn-soft" id="pm-reset" disabled={!dirty.length} onClick={reset}><i className="ti ti-arrow-back-up" />Discard</button>
          <button type="button" className="btn-primary btn-lg !rounded-xl font-bold" id="pm-save" disabled={!dirty.length} onClick={save}><i className="ti ti-device-floppy" />Save permissions</button>
        </div>
      </div>
    </CustomPage>
  );
}
