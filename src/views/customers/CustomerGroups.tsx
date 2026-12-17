"use no memo";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { ListPage, Metric } from "@/components/shop";
import Switch from "@/components/ui/Switch";
import { customerStats, db, group, uid } from "@/core/data/shop";
import { money, moneyShort, pct } from "@/utils/format";
import { str, type GroupRow } from "./shared/common";

const GROUP_ICONS: [string, string][] = [["ti-crown", "Crown"], ["ti-medal", "Medal"], ["ti-sparkles", "Sparkles"], ["ti-packages", "Packages"], ["ti-briefcase", "Briefcase"], ["ti-school", "School"], ["ti-heart", "Heart"], ["ti-star", "Star"], ["ti-diamond", "Diamond"], ["ti-users", "People"]];

const rows = (): GroupRow[] => db.groups.map((g) => {
  const ms = db.customers.filter((c) => c.groups.includes(g.id));
  return { ...g, members: ms.length, spend: ms.reduce((s, c) => s + customerStats(c.id).spent, 0) };
});

/** Customer Groups (/customer-groups): segment cards with discount, activate switch, add/edit/delete. */
export default function CustomerGroups() {
  return (
    <ListPage<GroupRow>
      group="customers" current="customerGroups" title="Customer Groups" icon="ti-users-group" groupTo="customers"
      description="Segments that unlock their own discounts. Customers join automatically by spend or are added by hand."
      pageKey="groups" noun="group" addLabel="Add group" searchPlaceholder="Search groups…"
      rows={rows}
      card={(g, actions, api) => (
        <article className={`oc oc-hover tone-${g.tone} flex flex-col p-5 ${g.status !== "active" ? "opacity-75" : ""}`} data-id={g.id}>
          <div className="flex items-start gap-3">
            <span className={`oc-ico tone-${g.tone} !size-12 !text-2xl`}><i className={`ti ${g.icon}`} /></span>
            <div className="min-w-0 flex-1"><h3 className="truncate text-sm font-extrabold text-ink">{g.name}</h3><p className="mt-0.5 text-[11px] text-muted">{g.rule}</p></div>
            {g.auto ? <span className="chip chip-sky">Auto</span> : <span className="chip chip-muted">Manual</span>}
          </div>
          <p className="mt-3 line-clamp-2 min-h-[2rem] text-[11.5px] leading-snug text-muted">{g.desc || "No description."}</p>
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center"><Metric label="Members" value={g.members} tone={g.tone} /><Metric label="Spend" value={moneyShort(g.spend)} tone="sage" /><Metric label="Discount" value={g.discount + "%"} tone="gold" /></dl>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <Switch checked={g.status === "active"} label={g.name + " active"} onChange={(on) => {
              const r = group(g.id); if (!r) return;
              r.status = on ? "active" : "inactive";
              api.done(`${g.name} ${on ? "activated" : "deactivated"}`, on ? "success" : "info");
            }} />
            <span className="text-[11px] text-muted">{g.status === "active" ? "Active" : "Inactive"}</span>
            <Link to={`${all_routes.customers}?group=${g.id}`} className="btn-soft ml-auto !px-2.5 !py-1.5 text-[11px]"><i className="ti ti-users" />Members</Link>
            {actions}
          </div>
        </article>
      )}
      empty={{ icon: "ti-users-group", title: "No groups yet", text: "Create a group to give a segment its own discount." }}
      kpis={(all) => {
        const grouped = new Set<string>(); db.customers.forEach((c) => { if (c.groups.length) grouped.add(c.id); });
        const top = [...all].sort((a, b) => b.spend - a.spend)[0];
        return [
          { label: "Groups", value: all.length, icon: "ti-users-group", tone: "gold", delta: all.filter((g) => g.status === "active").length + " active", deltaTone: "chip-sky", trend: [3, 4, 4, 5, 5, 6, all.length], note: "Customer segments" },
          { label: "Grouped customers", value: grouped.size, icon: "ti-users", tone: "sage", delta: pct(grouped.size, db.customers.length) + "%", trend: [8, 10, 12, 14, 15, 17, grouped.size], note: "In at least one group" },
          { label: "Top group", text: top ? top.name : "—", icon: "ti-crown", tone: "plum", delta: top ? moneyShort(top.spend) : "", deltaTone: "chip-gold", note: "By lifetime spend" },
          { label: "Avg. group discount", value: all.length ? all.reduce((s, g) => s + g.discount, 0) / all.length : 0, decimals: 1, suffix: "%", icon: "ti-discount-2", tone: "clay", trend: [6, 7, 8, 8, 9, 9, 9], note: "Applied automatically at checkout" },
        ];
      }}
      filters={[{ id: "status", label: "Status", all: "Any status", options: [["active", "Active"], ["inactive", "Inactive"]], test: (g, v) => g.status === v }]}
      sorts={{
        members: ["Most members", (a, b) => b.members - a.members],
        spend: ["Highest spend", (a, b) => b.spend - a.spend],
        name: ["Name A–Z", (a, b) => a.name.localeCompare(b.name)],
      }}
      search={(g) => g.name + " " + g.desc + " " + g.rule}
      form={{
        title: (g) => (g ? "Edit group" : "Add group"), sub: (g) => (g ? g.name : "A segment with its own discount"), icon: "ti-users-group",
        fields: [
          { id: "name", label: "Group name", required: true, maxlength: 28, span: 2 },
          { id: "desc", label: "Description", type: "textarea", rows: 2, max: 140 },
          { id: "icon", label: "Icon", type: "select", options: GROUP_ICONS },
          { id: "tone", label: "Color", type: "select", options: ["gold", "sage", "sky", "clay", "plum"] },
          { id: "discount", label: "Discount", type: "number", min: 0, max: 90, suffix: "%", required: true },
          { id: "minSpend", label: "Auto-add at spend of", type: "number", min: 0, prefix: "₹", hint: "0 means members are added by hand." },
          { id: "status", label: "Status", type: "select", options: [["active", "Active"], ["inactive", "Inactive"]] },
        ],
        defaults: () => ({ icon: "ti-star", tone: "gold", discount: 5, minSpend: 0, status: "active" }),
        toValues: (g) => ({ name: g.name, desc: g.desc, icon: g.icon, tone: g.tone, discount: g.discount, minSpend: g.minSpend, status: g.status }),
        validate: (v, g) => (db.groups.some((x) => x.id !== g?.id && x.name.toLowerCase() === str(v.name).toLowerCase()) ? { name: "A group with this name already exists." } : {}),
        save: (v, g) => {
          const minSpend = Number(v.minSpend) || 0;
          const rule = minSpend > 0 ? `Lifetime spend of ${money(minSpend)} or more` : g && g.id === "grp-new" ? g.rule : "Added manually";
          const data = { name: str(v.name), desc: str(v.desc), icon: str(v.icon), tone: str(v.tone), discount: Number(v.discount) || 0, minSpend, status: str(v.status), rule, auto: minSpend > 0 || !!(g && g.id === "grp-new") };
          let rec = g ? group(g.id) : undefined;
          if (g) { if (!rec) return false; Object.assign(rec, data); }
          else { rec = { id: uid("grp"), createdAt: new Date().toISOString(), ...data }; db.groups.push(rec); }
          const target = rec;
          if (target.minSpend > 0) db.customers.forEach((c) => { if (customerStats(c.id).spent >= target.minSpend && !c.groups.includes(target.id)) c.groups.push(target.id); });
          return g ? `${data.name} updated` : `${data.name} created`;
        },
      }}
      del={{
        title: (g) => `Delete “${g.name}”?`, message: () => "The group is removed. Customers keep their profiles.", confirm: "Delete group",
        block: (g) => (g.members ? `“${g.name}” has ${g.members} members. Move them out first.` : ""),
        run: (g) => { db.groups = db.groups.filter((x) => x.id !== g.id); return `“${g.name}” deleted`; },
      }}
    />
  );
}
