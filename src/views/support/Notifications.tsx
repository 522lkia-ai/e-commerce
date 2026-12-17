"use no memo";
/* Notifications (`notifications` in `M_modules_pages_support`): alert inbox, read / unread, Mark all read, preferences card. */
import { Chip, EngineListPage, IconTile, Pill, SwitchRow, toast, useRevision, type ListConfig } from "@/components/engine";
import { CITIES, persistSettings, rng, settings } from "@/core/data/mstore";
import { ago, plural } from "@/utils/format";
import { isoAgo, kp, trend } from "./shared/helpers";

export interface Notification { id: string; type: string; title: string; message: string; read: boolean; createdAt: string }

const NTYPES: Record<string, [icon: string, tone: string, label: string]> = {
  order: ["ti-shopping-cart", "gold", "Order"], stock: ["ti-package", "clay", "Stock"], payment: ["ti-credit-card", "sage", "Payment"],
  review: ["ti-message-star", "plum", "Review"], customer: ["ti-user-plus", "sky", "Customer"], system: ["ti-server-cog", "gold", "System"],
};
const TYPE_OPTS = Object.entries(NTYPES).map(([k, v]) => [k, v[2]] as const);

const notifSeed = (): Notification[] => {
  const T: Record<string, [string, string][]> = {
    order: [["New order received", "Order #10{n} was placed for 3 items."], ["Order shipped", "Order #10{n} was handed to the courier."]],
    stock: [["Low stock alert", "Organic Honey 500g is down to {n} units."], ["Out of stock", "Steel Flask 1L just sold out."]],
    payment: [["Payment received", "A payment of 2,{n}00 was settled."], ["Payment failed", "A card payment for order #10{n} was declined."]],
    review: [["New product review", "A customer left a 4 star review on Cotton Kurta."], ["Review needs moderation", "A review is waiting for approval."]],
    customer: [["New customer signed up", "A new shopper joined from {c}."]],
    system: [["Backup completed", "Nightly backup finished without errors."], ["Plugin update available", "Version 2.4 of the shipping plugin is ready."]],
  };
  const r = rng(1999), types = Object.keys(T);
  return Array.from({ length: 26 }, (_, i) => {
    const type = types[i % types.length], [title, msg] = r.pick(T[type]);
    return { id: "NT-" + (1001 + i), type, title, message: msg.replace("{n}", String(r.int(10, 99))).replace("{c}", r.pick(CITIES)), read: i > 6 && r.chance(0.7), createdAt: isoAgo(0, i * 3 + r.int(0, 3), r.int(0, 50)) };
  });
};

type Prefs = { email: boolean; push: boolean; sms: boolean; inapp: boolean; digest: boolean };
const PREF_DEFAULTS: Prefs = { email: true, push: true, sms: false, inapp: true, digest: false };
const PREFS: [keyof Prefs, string, string][] = [["email", "Email", "Send alerts to your support inbox"], ["push", "Browser push", "Desktop pop-ups while the admin is open"], ["sms", "SMS", "Text message for critical stock and payment alerts"], ["inapp", "In-app", "Show a badge in the top bar"], ["digest", "Daily digest", "One summary email each morning"]];

function PrefsCard() {
  const [, bump] = useRevision();
  const s = settings<Prefs>("notification-prefs", PREF_DEFAULTS);
  const set = (k: keyof Prefs, label: string, on: boolean) => {
    s[k] = on; persistSettings("notification-prefs");
    toast(`${label} alerts ${on ? "on" : "off"}`, "info");
    bump();
  };
  return (
    <section id="prefs-card" className="oc rise rise-2 p-5" aria-labelledby="prefs-t">
      <div className="section-head">
        <span className="oc-ico tone-sky !size-10"><i className="ti ti-adjustments" /></span>
        <div>
          <h2 id="prefs-t" className="oc-title">Notification preferences</h2>
          <p className="text-[11px] text-muted">Choose how you want to be alerted. Changes save automatically.</p>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {PREFS.map(([k, l, h]) => <SwitchRow key={k} id={"pref-" + k} label={l} hint={h} checked={!!s[k]} onChange={(on) => set(k, l, on)} />)}
      </div>
    </section>
  );
}

const cfg: ListConfig<Notification> = {
  group: "support", current: "notifications", key: "notifications", seed: notifSeed, idPrefix: "NT-", idStart: 1001, title: "Notifications", icon: "ti-bell", singular: "notification",
  desc: "Everything that needs your attention across orders, stock, payments and reviews.", addLabel: "Add notification",
  defaults: { read: false, type: "system" },
  heroActions: [{
    id: "readall", label: "Mark all read", icon: "ti-checks",
    run: (api) => {
      const n = api.rows.filter((r) => !r.read).length;
      if (!n) { api.toast("Everything is already read", "info"); return false; }
      api.rows.forEach((r) => { r.read = true; });
      api.save(); api.toast(`${plural(n, "notification")} marked as read`);
    },
  }],
  kpis: (rows) => {
    const un = rows.filter((r) => !r.read), urgent = un.filter((r) => r.type === "stock" || r.type === "payment");
    return [
      kp("Total", rows.length, "ti-bell", "gold", "All notifications", { trend: trend(81) }),
      kp("Unread", un.length, "ti-bell-ringing", "clay", un.length ? "Waiting for you" : "All caught up", { trend: trend(82) }),
      kp("Needs attention", urgent.length, "ti-alert-triangle", "sky", "Unread stock and payment alerts", { trend: trend(83) }),
      kp("Today", rows.filter((r) => Date.now() - new Date(r.createdAt).getTime() < 864e5).length, "ti-calendar", "sage", "Received in 24 hours", { trend: trend(84) }),
    ];
  },
  tabs: [["all", "All", () => true], ["unread", "Unread", (r) => !r.read], ["read", "Read", (r) => r.read]],
  filters: [{ key: "type", label: "All types", options: TYPE_OPTS }],
  search: ["title", "message"],
  sorts: [["new", "Newest", (a, b) => b.createdAt.localeCompare(a.createdAt)], ["old", "Oldest", (a, b) => a.createdAt.localeCompare(b.createdAt)]],
  columns: [
    {
      label: "Notification",
      cell: (r) => {
        const t = NTYPES[r.type] || NTYPES.system;
        return (
          <div className="flex items-center gap-3">
            {r.read ? <span className="size-2 shrink-0" /> : <span className="size-2 shrink-0 rounded-full bg-primary" title="Unread" />}
            <IconTile icon={t[0]} tone={t[1]} size="2.25rem" />
            <div className="min-w-0 max-w-[26rem]">
              <p className={`truncate text-[13px] ${r.read ? "font-semibold" : "font-extrabold"} text-ink`}>{r.title}</p>
              <p className="truncate text-[11px] text-muted">{r.message}</p>
            </div>
          </div>
        );
      },
    },
    { label: "Type", cell: (r) => <Chip tone="sky">{(NTYPES[r.type] || NTYPES.system)[2]}</Chip> },
    { label: "Status", cell: (r) => (r.read ? <Pill label="Read" tone="muted" /> : <Pill label="Unread" tone="info" />) },
    { label: "Received", cell: (r) => <span className="text-xs text-muted">{ago(r.createdAt)}</span> },
  ],
  form: {
    title: "Add notification", sub: "Create a manual reminder for the team.",
    fields: [
      { name: "title", label: "Title", required: true, max: 80, col: 2 },
      { name: "type", label: "Type", type: "select", options: TYPE_OPTS, col: 2 },
      { name: "message", label: "Message", type: "textarea", required: true, rows: 3, max: 240, col: 2 },
    ],
  },
  actions: [{ id: "rd", icon: "ti-mail-opened", label: "Mark read or unread", run: (r, a) => { r.read = !r.read; a.toast(r.read ? "Marked as read" : "Marked as unread", "info"); } }],
  bulk: [{ id: "read", label: "Mark read", icon: "ti-mail-opened", set: { read: true } }, { id: "unread", label: "Mark unread", icon: "ti-mail", set: { read: false } }],
  export: [["ID", (r) => r.id], ["Type", (r) => r.type], ["Title", (r) => r.title], ["Message", (r) => r.message], ["Read", (r) => (r.read ? "Yes" : "No")], ["Received", (r) => r.createdAt]],
};

export default function Notifications() {
  return <EngineListPage cfg={cfg} after={<PrefsCard />} />;
}
