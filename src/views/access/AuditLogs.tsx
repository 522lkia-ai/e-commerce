"use no memo";
/* Audit Logs (`auditLogs` in `M_modules_pages_access`): security and data-change events with before/after values; rows open a detail drawer. */
import { CellTitle, EngineListPage, Pill, type ListConfig } from "@/components/engine";
import type { PillTone } from "@/components/ui/Pill";
import { auditRows, uniq, type AuditRow } from "./shared/data";
import { Recorded } from "./shared/cells";

const SEV_TONE: Record<string, PillTone> = { info: "info", warning: "warn", critical: "danger" };
const SevPill = ({ s }: { s: string }) => <Pill label={s} tone={SEV_TONE[s]} />;
const SEV = ["info", "warning", "critical"];

const cfg: ListConfig<AuditRow> = {
  group: "access", current: "auditLogs", key: "audit-logs", seed: auditRows, idPrefix: "AUD-", idStart: 5001, singular: "audit event", title: "Audit Logs", icon: "ti-clipboard-check", tone: "clay",
  desc: "Security and data-change events with before and after values. Open any row for the full trail.", per: 12, select: false, minWidth: 56,
  kpis: (rows) => {
    const week = rows.filter((r) => Date.now() - new Date(r.at).getTime() < 7 * 864e5);
    return [
      { label: "Events (30 days)", value: rows.length, icon: "ti-clipboard-check", tone: "gold", trend: [3, 5, 4, 7, 6, 8, 7], note: `${week.length} in the last 7 days` },
      { label: "Critical", value: rows.filter((r) => r.severity === "critical").length, icon: "ti-alert-octagon", tone: "clay", deltaTone: "chip-down", delta: "Review", note: "Needs a second look" },
      { label: "Warnings", value: rows.filter((r) => r.severity === "warning").length, icon: "ti-alert-triangle", tone: "plum", note: "Sensitive changes" },
      { label: "Actors", value: new Set(rows.map((r) => r.actor)).size, icon: "ti-user-search", tone: "sky", note: "Admins with recorded changes" },
    ];
  },
  tabs: [["all", "All", () => true], ["critical", "Critical", (r) => r.severity === "critical"], ["warning", "Warnings", (r) => r.severity === "warning"], ["info", "Info", (r) => r.severity === "info"]],
  filters: [
    { label: "All entities", key: "entityType", get: (r) => r.entityType, options: ["Customer", "Order", "Product", "Role", "Setting", "User"] },
    { label: "All actors", key: "actor", get: (r) => r.actor, get options() { return uniq(auditRows().map((r) => r.actor)); } },
  ],
  search: (r) => `${r.event} ${r.entity} ${r.entityType} ${r.actor} ${r.ip} ${r.id}`,
  sorts: [
    ["new", "Newest first", (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime()],
    ["sev", "Severity", (a, b) => SEV.indexOf(b.severity) - SEV.indexOf(a.severity)],
  ],
  columns: [
    { label: "Event", cell: (r, ctx) => ctx.link(r, <CellTitle title={r.event} sub={`${r.entityType} · ${r.entity}`} />) },
    { label: "Severity", cell: (r) => <SevPill s={r.severity} /> },
    { label: "Actor", cell: (r) => <span className="text-xs font-semibold text-ink">{r.actor}</span> },
    { label: "IP address", cell: (r) => <span className="font-mono text-[11px] text-muted">{r.ip}</span> },
    { label: "When", cell: (r) => <Recorded at={r.at} /> },
  ],
  detailTitle: (r) => r.event,
  detail: (r) => (
    <>
      <div className="flex flex-wrap items-center gap-2"><SevPill s={r.severity} /><span className="chip chip-muted">{r.entityType}</span><span className="font-mono text-[11px] text-muted">{r.id}</span></div>
      <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-line p-4 text-xs">
        <div><dt className="text-muted">Entity</dt><dd className="mt-0.5 font-semibold text-ink">{r.entity}</dd></div>
        <div><dt className="text-muted">Performed by</dt><dd className="mt-0.5 font-semibold text-ink">{r.actor}</dd></div>
        <div><dt className="text-muted">IP address</dt><dd className="mt-0.5 font-mono font-semibold text-ink">{r.ip}</dd></div>
        <div><dt className="text-muted">When</dt><dd className="mt-0.5 font-semibold text-ink">{new Date(r.at).toLocaleString("en-IN")}</dd></div>
      </dl>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-line p-4"><p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted"><i className="ti ti-arrow-back-up" />Before</p><p className="mt-2 break-words font-mono text-xs text-ink">{r.before}</p></div>
        <div className="rounded-2xl border border-line p-4" style={{ background: "rgb(79 154 106 / .08)" }}><p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted"><i className="ti ti-arrow-forward-up" />After</p><p className="mt-2 break-words font-mono text-xs text-ink">{r.after}</p></div>
      </div>
    </>
  ),
  export: [["ID", (r) => r.id], ["Event", (r) => r.event], ["Severity", (r) => r.severity], ["Entity type", (r) => r.entityType], ["Entity", (r) => r.entity], ["Actor", (r) => r.actor], ["IP", (r) => r.ip], ["Before", (r) => r.before], ["After", (r) => r.after], ["When", (r) => r.at]],
};

export default function AuditLogs() {
  return <EngineListPage cfg={cfg} />;
}
