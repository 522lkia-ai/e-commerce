"use no memo";
/* Roles (`rolesPage` in `M_modules_pages_access`): permission bundles assigned to admin users.
   New role (optionally copying another role's permissions), edit (built-ins can't be renamed), delete unused custom
   roles; "Edit permissions" opens the Permissions page on that role. */
import type { CSSProperties } from "react";
import { useNavigate, type NavigateFunction } from "react-router-dom";
import { CellTitle, EngineListPage, IconTile, type ListConfig } from "@/components/engine";
import { persist } from "@/core/data/mstore";
import { all_routes } from "@/routes/all_routes";
import { TONES, TONE_HEX, TOTAL, getEditingId, perms, permsOf, roles, useEditTracker, users, type Role } from "./shared/data";

const userCount = (id: string) => users().filter((u) => u.role === id).length;

const makeCfg = (navigate: NavigateFunction): ListConfig<Role> => ({
  group: "access", current: "roles", key: "roles", seed: roles, idPrefix: "ROLE-", idStart: 1, singular: "role", title: "Roles", icon: "ti-id-badge-2", tone: "plum",
  desc: "Bundles of permissions you assign to admin users. Edit what each role can do on the Permissions page.", addLabel: "New role", canDelete: false, select: false, per: 10, minWidth: 48,
  kpis: (rows) => {
    const us = users(), cnt = rows.map((r) => permsOf(r.id).length), assigned = us.filter((u) => rows.some((r) => r.id === u.role)).length;
    return [
      { label: "Roles", value: rows.length, icon: "ti-id-badge-2", tone: "gold", trend: [4, 5, 6, 6, 7, 7, rows.length], note: `${rows.filter((r) => r.builtin).length} built-in, ${rows.filter((r) => !r.builtin).length} custom` },
      { label: "Admins assigned", value: assigned, icon: "ti-user-shield", tone: "sky", note: `Across ${new Set(us.map((u) => u.role)).size} roles in use` },
      { label: "Avg. permissions", value: rows.length ? Math.round(cnt.reduce((s, n) => s + n, 0) / rows.length) : 0, icon: "ti-lock-access", tone: "sage", note: `Out of ${TOTAL} possible` },
      { label: "Unused roles", value: rows.filter((r) => !us.some((u) => u.role === r.id)).length, icon: "ti-user-question", tone: "clay", note: "No admin assigned yet" },
    ];
  },
  tabs: [["all", "All roles", () => true], ["builtin", "Built-in", (r) => r.builtin], ["custom", "Custom", (r) => !r.builtin]],
  search: (r) => `${r.name} ${r.desc}`,
  sorts: [
    ["access", "Most access", (a, b) => permsOf(b.id).length - permsOf(a.id).length],
    ["name", "Name A–Z", (a, b) => a.name.localeCompare(b.name)],
    ["users", "Most users", (a, b) => userCount(b.id) - userCount(a.id)],
  ],
  columns: [
    { label: "Role", cell: (r) => <div className="flex items-center gap-3"><IconTile icon={r.builtin ? "ti-shield-star" : "ti-id-badge-2"} tone={r.tone} /><CellTitle title={r.name} sub={r.desc} /></div> },
    { label: "Type", cell: (r) => (r.builtin ? <span className="chip chip-gold"><i className="ti ti-lock" />Built-in</span> : <span className="chip chip-muted">Custom</span>) },
    { label: "Users", num: true, cell: (r) => <b className="tabular-nums text-ink">{userCount(r.id)}</b> },
    {
      label: "Permissions", cell: (r) => {
        const n = permsOf(r.id).length;
        return (
          <div className="min-w-[9rem]">
            <div className="flex items-center justify-between text-xs"><b className="tabular-nums text-ink">{n}</b><span className="text-muted">of {TOTAL}</span></div>
            <div className="track mt-1.5" style={{ "--tone": TONE_HEX[r.tone] || "#c98a1b" } as CSSProperties}><span style={{ width: `${Math.round((n / TOTAL) * 100)}%` }} /></div>
          </div>
        );
      },
    },
  ],
  export: [["ID", (r) => r.id], ["Role", (r) => r.name], ["Description", (r) => r.desc], ["Built-in", (r) => (r.builtin ? "Yes" : "No")], ["Users", (r) => userCount(r.id)], ["Permissions", (r) => permsOf(r.id).length]],
  defaults: { tone: "gold", clone: "" },
  form: {
    title: "New role", editTitle: "Edit role", sub: "Name the role, then fine-tune its permissions on the Permissions page.", submit: "Create role",
    fields: [
      {
        name: "name", label: "Role name", type: "text", required: true, max: 40, col: 2,
        validate: (v) => {
          const id = getEditingId(), cur = roles().find((r) => r.id === id);
          if (cur && cur.builtin && cur.name !== v) return "Built-in roles can’t be renamed.";
          return roles().some((r) => r.id !== id && r.name.toLowerCase() === String(v).toLowerCase()) ? "A role with this name already exists." : "";
        },
      },
      { name: "desc", label: "Description", type: "textarea", max: 140, col: 2, rows: 2, placeholder: "What is this role for?" },
      { name: "tone", label: "Colour", type: "select", options: TONES },
      { name: "clone", label: "Copy permissions from", type: "select", hint: "Only applies to new roles.", get options() { return [["", "Start empty"] as const, ...roles().map((r) => [r.id, r.name] as const)]; } },
    ],
  },
  onSave: (r, isNew) => {
    if (isNew) { const src = r.clone ? permsOf(r.clone).slice() : []; perms().push({ id: r.id, perms: src }); persist("role-perms"); r.builtin = false; }
    delete r.clone;
  },
  actions: [
    { id: "perm", icon: "ti-lock-access", label: "Edit permissions", run: (r) => { navigate(all_routes.permissions + "?role=" + encodeURIComponent(r.id)); return false; } },
    {
      id: "remove", icon: "ti-trash", label: "Delete role", show: (r) => !r.builtin,
      run: async (r, api) => {
        const n = userCount(r.id);
        if (n) { api.toast(`Reassign the ${n} admin${n > 1 ? "s" : ""} using “${r.name}” before deleting it.`, "warning"); return false; }
        if (!(await api.confirmBox({ title: `Delete “${r.name}”?`, message: "Its permission set is removed too. This can’t be undone.", confirm: "Delete role" }))) return false;
        api.rows.splice(api.rows.indexOf(r), 1);
        const p = perms(), i = p.findIndex((x) => x.id === r.id);
        if (i >= 0) { p.splice(i, 1); persist("role-perms"); }
        api.toast("Role deleted", "danger");
      },
    },
  ],
});

export default function Roles() {
  useEditTracker();
  const navigate = useNavigate();
  return <EngineListPage cfg={makeCfg(navigate)} />;
}
