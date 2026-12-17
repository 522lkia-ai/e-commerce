"use no memo";
import { Link } from "react-router-dom";
import { all_routes } from "@/routes/all_routes";
import { Avatar, Chip, CustCell, DefList, ListPage, MetricGrid, Metric, OrderChip, OrderLink, Section, Tag } from "@/components/shop";
import { STATES, customer, db, group, nextSeq, ordersOf, addressLine } from "@/core/data/shop";
import { ago, fmtDate, money, moneyShort, num, pct } from "@/utils/format";
import GroupChips from "./shared/GroupChips";
import { SOURCES, custRows, hasGroups, isNew, str, type CustRow } from "./shared/common";

/** All Customers (/customers): searchable, filterable customer list with profile drawer, add/edit form, block, bulk actions and CSV. */
export default function Customers() {
  const allStates = () => [...new Set(db.customers.map((c) => c.state))].sort();
  return (
    <ListPage<CustRow>
      group="customers" current="customers" title="All Customers" icon="ti-users" groupTo="customers"
      description="Everyone who has shopped with you. Search profiles, segment by group, block bad actors and see who your best customers are."
      pageKey="customers" noun="customer" addLabel="Add customer" searchPlaceholder="Search name, email, phone or city…"
      rows={custRows}
      empty={{ icon: "ti-users-off", title: "No customers found", text: "Add your first customer to get started." }}
      kpis={(all) => {
        const withOrders = all.filter((c) => c.st.live > 0), repeat = all.filter((c) => c.st.live > 1);
        const fresh = all.filter(isNew).length, ltv = withOrders.length ? withOrders.reduce((s, c) => s + c.st.spent, 0) / withOrders.length : 0;
        return [
          { label: "Total customers", value: all.length, icon: "ti-users", tone: "gold", delta: all.filter((c) => c.status === "active").length + " active", deltaTone: "chip-sky", trend: [14, 15, 17, 18, 20, 22, all.length], note: "Across all channels" },
          { label: "New this month", value: fresh, icon: "ti-user-plus", tone: "sage", delta: pct(fresh, all.length) + "%", trend: [1, 2, 2, 3, 4, 4, fresh], note: "Joined in the last 30 days" },
          { label: "Repeat purchase rate", value: pct(repeat.length, withOrders.length), suffix: "%", icon: "ti-repeat", tone: "sky", delta: repeat.length + " repeat buyers", deltaTone: "chip-sky", trend: [38, 41, 40, 44, 47, 46, 50], note: "Customers with 2+ orders" },
          { label: "Avg. lifetime value", text: moneyShort(ltv), icon: "ti-coins", tone: "plum", delta: "+6.4%", deltaIcon: "ti-trending-up", trend: [5, 6, 6, 7, 7, 8, 8], note: "Spend per buying customer" },
        ];
      }}
      tabs={[["active", "Active", (c) => c.status === "active"], ["new", "New", isNew], ["vip", "VIP", (c) => c.groups.includes("grp-vip")], ["blocked", "Blocked", (c) => c.status === "blocked"]]}
      filters={[
        { id: "group", label: "Filter by group", all: "All groups", options: () => db.groups.map((g) => [g.id, g.name] as const), test: (c, v) => c.groups.includes(v) },
        { id: "state", label: "Filter by state", all: "All states", options: allStates, test: (c, v) => c.state === v },
        { id: "mkt", label: "Marketing opt-in", all: "Any marketing", options: [["email", "Email subscribers"], ["sms", "SMS subscribers"], ["none", "Not subscribed"]], test: (c, v) => (v === "none" ? !c.marketing.email && !c.marketing.sms : !!c.marketing[v as "email" | "sms"]) },
      ]}
      sorts={{
        new: ["Newest first", (a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime()],
        name: ["Name A–Z", (a, b) => a.name.localeCompare(b.name)],
        spend: ["Highest spend", (a, b) => b.st.spent - a.st.spent],
        orders: ["Most orders", (a, b) => b.st.orders - a.st.orders],
      }}
      search={(c) => [c.name, c.email, c.phone, c.city, c.state, c.id, c.tags.join(" ")].join(" ")}
      minWidth="64rem"
      columns={[
        { h: "Customer", render: (c) => <CustCell c={c} sub={c.email} /> },
        { h: "Phone", render: (c) => <span className="whitespace-nowrap text-xs">{c.phone}</span> },
        { h: "Location", render: (c) => <><p className="text-xs font-semibold text-ink">{c.city}</p><p className="text-[11px] text-muted">{c.state}</p></> },
        { h: "Groups", render: (c) => (hasGroups(c) ? <GroupChips c={c} /> : <span className="text-xs text-muted">—</span>) },
        { h: "Orders", cls: "num", render: (c) => <Link to={`${all_routes.orders}?customer=${c.id}`} className="font-bold hover:text-primary">{c.st.orders}</Link> },
        { h: "Lifetime spend", cls: "num", render: (c) => <b>{money(c.st.spent)}</b> },
        { h: "Last order", render: (c) => <span className="whitespace-nowrap text-xs text-muted">{c.st.last ? ago(c.st.last) : "Never"}</span> },
        { h: "Status", render: (c) => <Chip kind="state" status={c.status} /> },
      ]}
      actions={[
        {
          id: "block", icon: "ti-ban", label: "Block", danger: true, when: (c) => c.status === "active",
          run: async (c, api) => {
            if (await api.confirm({ title: `Block ${c.name}?`, message: "They will not be able to place new orders until unblocked.", confirm: "Block customer", icon: "ti-ban", tone: "warning" })) {
              const r = customer(c.id); if (r) r.status = "blocked";
              api.done(`${c.name} blocked`, "warning");
            }
          },
        },
        { id: "unblock", icon: "ti-circle-check", label: "Unblock", when: (c) => c.status === "blocked", run: (c, api) => { const r = customer(c.id); if (r) r.status = "active"; api.done(`${c.name} unblocked`); } },
      ]}
      detail={(c, api) => ({
        thumb: <Avatar c={c} size="2.9rem" />, title: c.name, sub: c.email,
        body: (
          <>
            <div className="flex flex-wrap items-center gap-2"><Chip kind="state" status={c.status} /><GroupChips c={c} />{c.tags.map((t) => <Tag key={t}>{t}</Tag>)}</div>
            <MetricGrid><Metric label="Orders" value={c.st.orders} tone="gold" /><Metric label="Spent" value={moneyShort(c.st.spent)} tone="sage" /><Metric label="Avg. order" value={moneyShort(c.st.aov)} tone="sky" /></MetricGrid>
            <Section title="Profile">
              <DefList rows={[["Phone", c.phone], ["Location", c.city + ", " + c.state], ["Joined", fmtDate(c.joinedAt)], ["Source", c.source], ["Reward points", num(c.points)], ["Marketing", [c.marketing.email && "Email", c.marketing.sms && "SMS"].filter(Boolean).join(" · ") || "None"]]} />
            </Section>
            <Section title="Addresses">
              {c.addresses.map((a) => <div key={a.id} className="addr mb-2"><b>{a.label}{a.isDefault && <> <span className="chip chip-up ml-1">Default</span></>}</b>{addressLine(a)}</div>)}
            </Section>
            <Section title="Recent orders">
              {ordersOf(c.id).slice(0, 4).map((o) => (
                <div key={o.id} className="li-row mb-2"><div className="min-w-0 flex-1 text-xs"><OrderLink id={o.id} /><p className="text-[11px] text-muted">{fmtDate(o.createdAt)} · {money(o.total)}</p></div><OrderChip o={o} /></div>
              ))}
              {!ordersOf(c.id).length && <p className="text-xs text-muted">No orders yet.</p>}
            </Section>
          </>
        ),
        foot: (
          <>
            <Link to={`${all_routes.customerDetails}?id=${c.id}`} className="btn-soft"><i className="ti ti-user-circle" />Full profile</Link>
            <div className="flex gap-2"><button type="button" className="btn-soft" onClick={() => void api.run("edit", c)}><i className="ti ti-pencil" />Edit</button></div>
          </>
        ),
      })}
      form={{
        title: (c) => (c ? "Edit customer" : "Add customer"), sub: (c) => (c ? c.name : "Create a customer profile"), icon: "ti-user", size: "lg",
        fields: [
          { id: "name", label: "Full name", required: true, maxlength: 40, span: 2 },
          { id: "email", label: "Email", type: "email", required: true },
          { id: "phone", label: "Phone", type: "tel", placeholder: "+91 98765 43210" },
          { id: "line", label: "Address", placeholder: "Street, area", span: 2 },
          { id: "city", label: "City", required: true },
          { id: "state", label: "State", type: "select", options: STATES },
          { id: "pin", label: "PIN code", maxlength: 6 },
          { id: "source", label: "Acquired via", type: "select", options: SOURCES },
          { id: "mEmail", label: "Email marketing", type: "switch", hint: "Allow promotional emails" },
          { id: "mSms", label: "SMS marketing", type: "switch", hint: "Allow promotional text messages" },
        ],
        defaults: () => ({ state: "Karnataka", source: "Walk-in", mEmail: true, mSms: false }),
        toValues: (c) => {
          const a = c.addresses.find((x) => x.isDefault) || c.addresses[0];
          return { name: c.name, email: c.email, phone: c.phone, line: a?.line || "", city: c.city, state: c.state, pin: a?.pin || "", source: c.source, mEmail: c.marketing.email, mSms: c.marketing.sms };
        },
        validate: (v, c) => (db.customers.some((x) => x.id !== c?.id && x.email.toLowerCase() === str(v.email).toLowerCase()) ? { email: "A customer with this email already exists." } : {}),
        save: (v, c) => {
          const base = { name: str(v.name), email: str(v.email), phone: str(v.phone), city: str(v.city), state: str(v.state), source: str(v.source), marketing: { email: !!v.mEmail, sms: !!v.mSms } };
          const addr = { line: str(v.line), city: str(v.city), state: str(v.state), pin: str(v.pin) };
          if (c) {
            const r = customer(c.id);
            if (!r) return false;
            Object.assign(r, base);
            const a = r.addresses.find((x) => x.isDefault) || r.addresses[0];
            if (a) Object.assign(a, addr); else r.addresses.push({ id: "a1", label: "Home", ...addr, isDefault: true });
            return `${base.name} updated`;
          }
          db.customers.unshift({ id: "C-" + nextSeq("customer"), avatar: "", status: "active", joinedAt: new Date().toISOString(), groups: ["grp-new"], points: 0, tags: [], dob: "", wishlist: [], notes: [], addresses: [{ id: "a1", label: "Home", ...addr, isDefault: true }], ...base });
          return `${base.name} added`;
        },
      }}
      del={{
        title: (c) => `Delete ${c.name}?`, message: () => "The profile, addresses and notes are removed. This can’t be undone.", confirm: "Delete customer",
        block: (c) => (c.st.orders ? `${c.name} has ${c.st.orders} order${c.st.orders === 1 ? "" : "s"}. Block the customer instead of deleting.` : ""),
        run: (c) => { db.customers = db.customers.filter((x) => x.id !== c.id); return `${c.name} deleted`; },
      }}
      bulk={[
        {
          id: "group", label: "Add to group…", options: db.groups.map((g) => [g.id, g.name] as [string, string]),
          run: (rows, gid) => {
            rows.forEach((r) => { const c = customer(r.id); if (c && gid && !c.groups.includes(gid)) c.groups.push(gid); });
            return `${rows.length} added to ${gid ? group(gid)?.name : ""}`;
          },
        },
        {
          id: "block", label: "Block", icon: "ti-ban", confirm: (rows) => ({ title: `Block ${rows.length} customers?`, message: "They will not be able to place new orders.", confirm: "Block" }),
          run: (rows) => { rows.forEach((r) => { const c = customer(r.id); if (c) c.status = "blocked"; }); return `${rows.length} customers blocked`; },
        },
        {
          id: "delete", label: "Delete", icon: "ti-trash", danger: true, confirm: (rows) => ({ title: `Delete ${rows.length} customers?`, message: "Customers with orders are skipped. This can’t be undone.", confirm: "Delete" }),
          run: (rows) => {
            const ids = rows.filter((r) => !r.st.orders).map((r) => r.id);
            db.customers = db.customers.filter((c) => !ids.includes(c.id));
            return `${ids.length} deleted${ids.length < rows.length ? `, ${rows.length - ids.length} skipped (have orders)` : ""}`;
          },
        },
      ]}
      csv={{
        file: "customers.csv", head: ["ID", "Name", "Email", "Phone", "City", "State", "Groups", "Orders", "Lifetime spend", "Status", "Joined"],
        row: (c) => [c.id, c.name, c.email, c.phone, c.city, c.state, c.groups.map((g) => group(g)?.name || "").join("; "), c.st.orders, Math.round(c.st.spent), c.status, c.joinedAt.slice(0, 10)],
      }}
    />
  );
}
