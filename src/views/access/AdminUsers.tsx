"use no memo";
/* Admin Users (`adminUsers` in `M_modules_pages_access`): back-office users, their role and security status.
   Invite / edit with duplicate-email and last-Owner checks, resend invite, suspend, reactivate, remove. */
import { EngineListPage, Person, Pill, type ListConfig } from "@/components/engine";
import { OWNER, getEditingId, lastOwner, roleName, roles, useEditTracker, users, type AdminUser } from "./shared/data";
import { Recorded, RoleChip } from "./shared/cells";

const cfg: ListConfig<AdminUser> = {
  group: "access", current: "adminUsers", key: "admin-users", seed: users, idPrefix: "USR-", idStart: 1001, singular: "admin user", title: "Admin Users", icon: "ti-user-shield", tone: "sky",
  desc: "Everyone who can sign in to the back office, their role and security status.", addLabel: "Invite user", canDelete: false, select: false, minWidth: 54,
  defaults: { status: "invited", twofa: true },
  kpis: (rows) => {
    const act = rows.filter((r) => r.status === "active").length, inv = rows.filter((r) => r.status === "invited").length, tfa = rows.filter((r) => r.twofa).length;
    return [
      { label: "Admin users", value: rows.length, icon: "ti-user-shield", tone: "gold", trend: [6, 7, 8, 8, 9, 10, rows.length], delta: `${new Set(rows.map((r) => r.role)).size} roles in use`, deltaTone: "chip-sky", note: "With back-office access" },
      { label: "Active", value: act, icon: "ti-user-check", tone: "sage", trend: [5, 6, 7, 7, 8, 9, act], delta: Math.round((act / (rows.length || 1)) * 100) + "%", note: "Signed in recently" },
      { label: "Pending invites", value: inv, icon: "ti-mail-forward", tone: "sky", note: inv ? "Waiting to accept" : "No open invitations" },
      { label: "Two-factor on", value: rows.length ? Math.round((tfa / rows.length) * 100) : 0, suffix: "%", icon: "ti-shield-check", tone: "plum", delta: `${rows.length - tfa} without`, deltaTone: rows.length - tfa ? "chip-down" : "chip-up", note: "Recommended for everyone" },
    ];
  },
  tabs: [["all", "All", () => true], ["active", "Active", (r) => r.status === "active"], ["invited", "Invited", (r) => r.status === "invited"], ["suspended", "Suspended", (r) => r.status === "suspended"]],
  filters: [
    { label: "All roles", key: "role", get: (r) => r.role, get options() { return roles().map((r) => [r.id, r.name] as const); } },
    { label: "2FA: any", key: "twofa", get: (r) => (r.twofa ? "on" : "off"), options: [["on", "2FA on"], ["off", "2FA off"]] },
  ],
  search: (r) => `${r.name} ${r.email} ${roleName(r.role)} ${r.id}`,
  sorts: [
    ["name", "Name A–Z", (a, b) => a.name.localeCompare(b.name)],
    ["login", "Recent login", (a, b) => new Date(b.lastLogin || 0).getTime() - new Date(a.lastLogin || 0).getTime()],
    ["new", "Newest", (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()],
  ],
  columns: [
    { label: "User", cell: (r) => <Person name={r.name} sub={r.email} /> },
    { label: "Role", cell: (r) => <RoleChip id={r.role} /> },
    { label: "Status", cell: (r) => <Pill label={r.status} /> },
    {
      label: "Two-factor", cell: (r) => r.twofa
        ? <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink"><i className="ti ti-shield-check text-[#2f7d4f]" />Enabled</span>
        : <span className="inline-flex items-center gap-1.5 text-xs text-muted"><i className="ti ti-shield-off" />Off</span>,
    },
    { label: "Last login", cell: (r) => (r.lastLogin ? <Recorded at={r.lastLogin} /> : <span className="text-xs text-muted">Never</span>) },
  ],
  export: [["ID", (r) => r.id], ["Name", (r) => r.name], ["Email", (r) => r.email], ["Role", (r) => roleName(r.role)], ["Status", (r) => r.status], ["2FA", (r) => (r.twofa ? "Yes" : "No")], ["Last login", (r) => r.lastLogin || ""]],
  form: {
    title: "Invite admin user", editTitle: "Edit admin user", sub: "They receive an email to set a password and sign in.", submit: "Send invite",
    fields: [
      { name: "name", label: "Full name", type: "text", required: true, max: 60, col: 2, placeholder: "e.g. Rohan Mehta" },
      {
        name: "email", label: "Work email", type: "email", required: true, col: 2, placeholder: "name@company.com",
        validate: (v) => (users().some((u) => u.id !== getEditingId() && u.email.toLowerCase() === String(v).toLowerCase()) ? "Another admin already uses this email." : ""),
      },
      {
        name: "role", label: "Role", type: "select", required: true, get options() { return roles().map((r) => [r.id, r.name] as const); },
        validate: (v) => { const cur = users().find((u) => u.id === getEditingId()); return cur && lastOwner(cur) && v !== OWNER ? "At least one active Owner is required." : ""; },
      },
      { name: "status", label: "Status", type: "select", options: [["invited", "Invited"], ["active", "Active"], ["suspended", "Suspended"]] },
      { name: "twofa", label: "Require two-factor sign-in", type: "switch", col: 2, hint: "Asks for a one-time code after the password." },
    ],
  },
  onSave: (r, isNew, api) => { if (isNew) { r.lastLogin = null; api.toast(`Invitation sent to ${r.email}`, "info"); } },
  actions: [
    { id: "resend", icon: "ti-send", label: "Resend invite", show: (r) => r.status === "invited", run: (r, api) => { api.toast(`Invitation re-sent to ${r.email}`, "info"); return false; } },
    {
      id: "suspend", icon: "ti-user-off", label: "Suspend", show: (r) => r.status === "active",
      run: async (r, api) => {
        if (lastOwner(r)) { api.toast("The only active Owner can’t be suspended.", "warning"); return false; }
        if (!(await api.confirmBox({ title: `Suspend ${r.name}?`, message: "They are signed out immediately and cannot log in until reactivated.", confirm: "Suspend", icon: "ti-user-off" }))) return false;
        r.status = "suspended"; api.toast(`${r.name} suspended`, "warning");
      },
    },
    { id: "reactivate", icon: "ti-user-check", label: "Reactivate", show: (r) => r.status === "suspended", run: (r, api) => { r.status = "active"; api.toast(`${r.name} reactivated`); } },
    {
      id: "remove", icon: "ti-trash", label: "Remove user",
      run: async (r, api) => {
        if (lastOwner(r) || (r.role === OWNER && users().filter((u) => u.role === OWNER).length <= 1)) { api.toast("The only Owner can’t be removed.", "warning"); return false; }
        if (!(await api.confirmBox({ title: `Remove ${r.name}?`, message: "They lose all access. This can’t be undone.", confirm: "Remove" }))) return false;
        api.rows.splice(api.rows.indexOf(r), 1); api.toast("Admin user removed", "danger");
      },
    },
  ],
};

export default function AdminUsers() {
  useEditTracker();
  return <EngineListPage cfg={cfg} />;
}
