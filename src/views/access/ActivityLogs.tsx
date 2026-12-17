"use no memo";
/* Activity Logs (`activityLogs` in `M_modules_pages_access`): read-only record of what every admin did, where and from which device. */
import { EngineListPage, Person, Pill, type ListConfig } from "@/components/engine";
import type { PillTone } from "@/components/ui/Pill";
import { ACT_T, activity, roleName, uniq, users, type ActivityRow } from "./shared/data";
import { Recorded } from "./shared/cells";

const ACT_TONE: Record<string, PillTone> = { Created: "success", Updated: "info", Deleted: "danger", Viewed: "muted", Exported: "warn", Login: "info" };

const cfg: ListConfig<ActivityRow> = {
  group: "access", current: "activityLogs", key: "activity-logs", seed: activity, idPrefix: "ACT-", idStart: 7001, singular: "event", title: "Activity Logs", icon: "ti-activity", tone: "sage",
  desc: "A running record of what every admin did, where, and from which device.", per: 15, select: false, minWidth: 62,
  kpis: (rows) => {
    const day = rows.filter((r) => Date.now() - new Date(r.at).getTime() < 864e5), mc: Record<string, number> = {};
    rows.forEach((r) => { mc[r.module] = (mc[r.module] || 0) + 1; });
    const top = Object.entries(mc).sort((a, b) => b[1] - a[1])[0];
    return [
      { label: "Events today", value: day.length, icon: "ti-activity", tone: "gold", trend: [8, 12, 9, 14, 11, 13, day.length], note: `${rows.length} in the last week` },
      { label: "Active admins", value: new Set(day.map((r) => r.user)).size, icon: "ti-users", tone: "sky", note: "Acted in the last 24h" },
      { label: "Busiest module", text: top ? top[0] : "–", icon: "ti-layout-grid", tone: "sage", note: top ? `${top[1]} events this week` : "" },
      { label: "Deletions", value: rows.filter((r) => r.action === "Deleted").length, icon: "ti-trash", tone: "clay", note: "This week" },
    ];
  },
  filters: [
    { label: "All users", key: "user", get: (r) => r.user, get options() { return uniq(activity().map((r) => r.user)); } },
    { label: "All modules", key: "module", get: (r) => r.module, options: Object.keys(ACT_T) },
    { label: "All actions", key: "action", get: (r) => r.action, options: ["Created", "Updated", "Deleted", "Viewed", "Exported", "Login"] },
  ],
  search: (r) => `${r.user} ${r.module} ${r.action} ${r.text} ${r.ip}`,
  sorts: [
    ["new", "Newest first", (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()],
    ["old", "Oldest first", (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()],
  ],
  columns: [
    { label: "User", cell: (r) => <Person name={r.user} sub={roleName(users().find((u) => u.name === r.user)?.role)} /> },
    { label: "Action", cell: (r) => <Pill label={r.action} tone={ACT_TONE[r.action] || "muted"} /> },
    { label: "Module", cell: (r) => <span className="text-xs font-semibold text-ink">{r.module}</span> },
    { label: "Details", cell: (r) => <span className="block max-w-[18rem] truncate text-xs text-muted" title={r.text}>{r.text}</span> },
    { label: "Time", cell: (r) => <Recorded at={r.at} /> },
    { label: "IP address", cell: (r) => <span className="font-mono text-[11px] text-muted">{r.ip}</span> },
    { label: "Device", cell: (r) => <span className="whitespace-nowrap text-xs text-muted">{r.device}</span> },
  ],
  export: [["ID", (r) => r.id], ["User", (r) => r.user], ["Module", (r) => r.module], ["Action", (r) => r.action], ["Details", (r) => r.text], ["Time", (r) => r.at], ["IP", (r) => r.ip], ["Device", (r) => r.device]],
};

export default function ActivityLogs() {
  return <EngineListPage cfg={cfg} />;
}
