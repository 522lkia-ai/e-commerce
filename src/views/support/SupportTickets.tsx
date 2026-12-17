"use no memo";
/* Support Tickets (`tickets` in `M_modules_pages_support`): SLA timers, filters, conversation drawer with reply + status. */
import { useState } from "react";
import { Chip, EngineListPage, Person, Pill, Sub, type ListApi, type ListConfig } from "@/components/engine";
import FldSelect from "@/components/prime/FldSelect";
import { NAMES, rng } from "@/core/data/mstore";
import { ago, plural } from "@/utils/format";
import { cap, dur, kp, trend, type ThreadMsg } from "./shared/helpers";
import { ReplyBox, Thread } from "./shared/Thread";

export interface Ticket {
  id: string; subject: string; description: string; customer: string; priority: string; status: string; assignee: string;
  channel: string; replies: ThreadMsg[]; respMin: number | null; createdAt: string;
}

const AGENTS = ["Aarav Shah", "Nisha Kapoor", "Rhea Dsouza", "Unassigned"];
const SLA_H: Record<string, number> = { urgent: 4, high: 8, medium: 24, low: 48 };
const PRIO = Object.keys(SLA_H);
const PRIO_TONE: Record<string, string> = { urgent: "down", high: "gold", medium: "sky", low: "muted" };
const CHANNELS = ["Email", "Chat", "Phone", "WhatsApp", "Web form"];
const STATUSES = [["open", "Open"], ["pending", "Pending"], ["resolved", "Resolved"], ["closed", "Closed"]] as const;

const ticketSeed = (): Ticket[] => {
  const S = [["Order not delivered after 7 days", "My order has not arrived yet and the tracking page has not updated in three days. Can you check what happened?"], ["Refund not received", "I returned the item last week and was told the refund would arrive in 5 days. Nothing yet."], ["Wrong item in the package", "I ordered the blue kettle but received a steel flask instead."], ["Unable to apply coupon at checkout", "The code FESTIVE20 shows invalid even though the email says it is active."], ["Payment deducted but order failed", "Money left my account but there is no order confirmation."], ["Request invoice with GST number", "Please share a GST invoice for my last order, company details attached."], ["Product arrived damaged", "The package was crushed and one of the glasses is broken."], ["Change delivery address", "I moved last week. Can the order go to my new address instead?"], ["How do I track my order?", "I cannot find the tracking link in my account page."], ["Account locked after password reset", "The reset email worked but I still cannot sign in."], ["Size exchange request", "The shoes run small. I would like to swap for the next size."], ["Missing item from multi-item order", "Two of the three items arrived. The third is not in the box."], ["Cancel my order", "I placed it by mistake. Please cancel before it ships."], ["Warranty claim for mixer grinder", "The motor stopped working after two months."], ["Delivery partner was rude", "The courier shouted at me when I asked for a call before delivery."]];
  const r = rng(2024), pr = ["low", "medium", "medium", "high", "urgent"], st = ["open", "open", "pending", "resolved", "closed", "resolved"];
  const REPLIES = ["Thanks for reaching out. I am looking into this right now and will update you shortly.", "I have escalated this to our logistics team. You should hear back within a few hours.", "The refund has been initiated and typically takes 3 to 5 working days to show up.", "Apologies for the trouble. A replacement is on its way and you do not need to return the original."];
  return Array.from({ length: 24 }, (_, i) => {
    const [subject, description] = S[i % S.length], status = r.pick(st), customer = NAMES[(i * 3) % NAMES.length], assignee = r.pick(AGENTS), mins = r.int(20, 60 * 24 * 6);
    const created = new Date(Date.now() - mins * 6e4).toISOString(), replies: ThreadMsg[] = [];
    if (status !== "open" || r.chance(0.3)) {
      const n = r.int(1, 2);
      for (let k = 0; k < n; k++) replies.push({ from: k % 2 ? "customer" : "agent", name: k % 2 ? customer : (assignee === "Unassigned" ? "Aarav Shah" : assignee), text: k % 2 ? "Thank you, I will wait for the update." : r.pick(REPLIES), at: new Date(Date.now() - (mins - 15 * (k + 1)) * 6e4).toISOString() });
    }
    const first = replies.find((x) => x.from === "agent");
    return { id: "TK-" + (1001 + i), subject: i >= S.length ? subject + " (follow-up)" : subject, description, customer, priority: r.pick(pr), status, assignee, channel: r.pick(CHANNELS), replies, respMin: first ? r.int(6, 180) : null, createdAt: created };
  });
};

const age = (r: Ticket) => Date.now() - new Date(r.createdAt).getTime();

function SlaCell({ r }: { r: Ticket }) {
  const a = age(r), due = SLA_H[r.priority] * 36e5;
  if (r.status === "resolved" || r.status === "closed") return <span className="text-xs text-muted">{"Closed in " + dur(Math.min(a, due * 1.2))}</span>;
  return a > due
    ? <><span className="chip chip-down"><i className="ti ti-alarm" />{"Overdue " + dur(a - due)}</span><br /><Sub>{"Open " + dur(a)}</Sub></>
    : <><span className="chip chip-up"><i className="ti ti-clock" />{dur(due - a) + " left"}</span><br /><Sub>{"Open " + dur(a)}</Sub></>;
}

const statusAfter = (s: string) => (s === "closed" ? "open" : s);

/** Adds an agent reply, records the first response time and sets the chosen status. */
function addReply(r: Ticket, text: string, status: string) {
  r.replies.push({ from: "agent", name: r.assignee === "Unassigned" ? "You" : r.assignee, text, at: new Date().toISOString() });
  if (r.respMin == null) r.respMin = Math.max(1, Math.round((Date.now() - new Date(r.createdAt).getTime()) / 6e4));
  r.status = status;
}

function TicketDetail({ r, api }: { r: Ticket; api: ListApi<Ticket> }) {
  const [st, setSt] = useState(() => statusAfter(r.status));
  const msgs: ThreadMsg[] = [{ from: "customer", name: r.customer, text: r.description || r.subject, at: r.createdAt }, ...r.replies];
  const send = (text: string) => {
    addReply(r, text, st);
    setSt(statusAfter(st));
    api.save(); api.refresh(); api.toast("Reply sent");
  };
  return (
    <>
      <div className="flex flex-wrap items-center gap-2"><Pill label={r.status} /><Chip tone={PRIO_TONE[r.priority]}>{cap(r.priority)}</Chip><Chip>{r.channel}</Chip></div>
      <div><h3 className="text-base font-extrabold leading-snug text-ink">{r.subject}</h3><p className="mt-1 text-xs text-muted">{r.id + " · opened " + ago(r.createdAt)}</p></div>
      <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-line p-3 text-xs">
        <div><dt className="text-muted">Customer</dt><dd className="font-bold text-ink">{r.customer}</dd></div>
        <div><dt className="text-muted">Assignee</dt><dd className="font-bold text-ink">{r.assignee}</dd></div>
        <div className="col-span-2"><dt className="text-muted">{`SLA (${SLA_H[r.priority]}h target)`}</dt><dd className="mt-1"><SlaCell r={r} /></dd></div>
      </dl>
      <Thread msgs={msgs} />
      {r.status === "closed" && <p className="rounded-xl bg-surface-2 p-3 text-center text-xs text-muted">This ticket is closed. Choose a status below and reply to reopen it.</p>}
      <ReplyBox
        placeholder={"Write a reply to " + r.customer + "…"} onSend={send}
        extra={(
          <div className="mr-auto flex items-center gap-2 text-xs text-muted">
            Set status
            <FldSelect className="fld fld-sm !w-auto" aria-label="Status after reply" value={st} onChange={(e) => setSt(e.target.value)}>
              {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </FldSelect>
          </div>
        )}
      />
    </>
  );
}

const cfg: ListConfig<Ticket> = {
  group: "support", current: "supportTickets", key: "tickets", seed: ticketSeed, idPrefix: "TK-", idStart: 1001, title: "Support Tickets", icon: "ti-ticket", singular: "ticket",
  desc: "Track customer issues from first contact to resolution, with SLA timers and a full conversation per ticket.",
  defaults: { status: "open", priority: "medium", channel: "Email", assignee: "Unassigned", respMin: null }, minWidth: 62,
  kpis: (rows) => {
    const live = rows.filter((r) => r.status === "open" || r.status === "pending"), over = live.filter((r) => age(r) > SLA_H[r.priority] * 36e5);
    const resp = rows.filter((r) => r.respMin != null), avg = resp.length ? resp.reduce((s, r) => s + (r.respMin || 0), 0) / resp.length : 0, done = rows.filter((r) => r.status === "resolved" || r.status === "closed").length;
    return [
      kp("Open tickets", live.length, "ti-ticket", "gold", rows.filter((r) => r.status === "open").length + " new, rest pending", { trend: trend(41) }),
      kp("SLA breached", over.length, "ti-alarm", "clay", over.length ? "Needs attention now" : "Everything on track", { delta: over.length ? "Overdue" : "On track", deltaTone: over.length ? "chip-down" : "chip-up", trend: trend(42) }),
      kp("Avg first response", 0, "ti-clock-hour-4", "sky", "Time to first agent reply", { text: dur(avg * 6e4), trend: trend(43) }),
      kp("Resolution rate", rows.length ? Math.round((done / rows.length) * 100) : 0, "ti-circle-check", "sage", plural(done, "ticket") + " resolved or closed", { suffix: "%", trend: trend(44) }),
    ];
  },
  tabs: [["all", "All", () => true], ["open", "Open", (r) => r.status === "open"], ["pending", "Pending", (r) => r.status === "pending"], ["resolved", "Resolved", (r) => r.status === "resolved"], ["closed", "Closed", (r) => r.status === "closed"]],
  filters: [{ key: "priority", label: "All priorities", options: PRIO.map((p) => [p, cap(p)] as const) }, { key: "assignee", label: "All assignees", options: AGENTS }, { key: "channel", label: "All channels", options: CHANNELS }],
  search: (r) => [r.id, r.subject, r.customer, r.assignee].join(" "),
  sorts: [["new", "Newest", (a, b) => b.createdAt.localeCompare(a.createdAt)], ["old", "Oldest", (a, b) => a.createdAt.localeCompare(b.createdAt)], ["prio", "Priority", (a, b) => PRIO.indexOf(a.priority) - PRIO.indexOf(b.priority) || a.createdAt.localeCompare(b.createdAt)]],
  columns: [
    { label: "Ticket", cell: (r, c) => c.link(r, <div className="min-w-0 max-w-[20rem]"><p className="truncate text-[13px] font-bold text-ink">{r.subject}</p><p className="text-[11px] text-muted">{`${r.id} · ${r.channel} · ${r.replies.length + 1} messages`}</p></div>) },
    { label: "Customer", cell: (r) => <Person name={r.customer} /> },
    { label: "Priority", cell: (r) => <Chip tone={PRIO_TONE[r.priority]}>{cap(r.priority)}</Chip> },
    { label: "Status", cell: (r) => <Pill label={r.status} /> },
    { label: "Assignee", cell: (r) => <span className={`text-xs ${r.assignee === "Unassigned" ? "text-muted" : "font-semibold text-ink"}`}>{r.assignee}</span> },
    { label: "Age / SLA", cell: (r) => <SlaCell r={r} /> },
  ],
  detailTitle: (r) => r.id,
  detail: (r, api) => <TicketDetail key={r.id} r={r} api={api} />,
  form: {
    title: "New ticket", sub: "Log an issue raised by phone, chat or email.", wide: true,
    fields: [
      { name: "subject", label: "Subject", required: true, max: 120, col: 2 },
      { name: "customer", label: "Customer", required: true, max: 60 },
      { name: "channel", label: "Channel", type: "select", options: CHANNELS },
      { name: "priority", label: "Priority", type: "select", options: PRIO.map((p) => [p, cap(p)] as const) },
      { name: "status", label: "Status", type: "select", options: STATUSES },
      { name: "assignee", label: "Assignee", type: "select", options: AGENTS },
      { name: "description", label: "Description", type: "textarea", required: true, rows: 4, max: 600, col: 2 },
    ],
  },
  onSave: (r, isNew) => { if (isNew) { r.replies = []; r.respMin = null; } },
  actions: [
    { id: "resolve", icon: "ti-circle-check", label: "Mark resolved", show: (r) => r.status === "open" || r.status === "pending", run: (r, a) => { r.status = "resolved"; a.toast("Ticket resolved"); } },
    { id: "reopen", icon: "ti-rotate", label: "Reopen", show: (r) => r.status === "resolved" || r.status === "closed", run: (r, a) => { r.status = "open"; a.toast("Ticket reopened", "info"); } },
  ],
  bulk: [{ id: "res", label: "Resolve", icon: "ti-circle-check", set: { status: "resolved" } }, { id: "pend", label: "Pending", icon: "ti-hourglass", set: { status: "pending" } }, { id: "close", label: "Close", icon: "ti-lock", set: { status: "closed" } }],
  export: [["ID", (r) => r.id], ["Subject", (r) => r.subject], ["Customer", (r) => r.customer], ["Priority", (r) => r.priority], ["Status", (r) => r.status], ["Assignee", (r) => r.assignee], ["Channel", (r) => r.channel], ["Created", (r) => r.createdAt]],
};

export default function SupportTickets() {
  return <EngineListPage cfg={cfg} />;
}
