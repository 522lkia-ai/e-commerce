"use no memo";
/* Contact Messages (`messages` in `M_modules_pages_support`): storefront enquiries, star / read / archive, reply drawer. */
import { useEffect } from "react";
import { Avatar, Chip, EngineListPage, Person, Pill, type ListApi, type ListConfig } from "@/components/engine";
import { NAMES, emailOf, rng } from "@/core/data/mstore";
import { ago, fmtDateTime, plural } from "@/utils/format";
import { isoAgo, kp, trend, type ThreadMsg } from "./shared/helpers";
import { ReplyBox, Thread } from "./shared/Thread";

export interface ContactMessage {
  id: string; name: string; email: string; subject: string; message: string;
  read: boolean; starred: boolean; archived: boolean; replies: ThreadMsg[]; createdAt: string;
}

const msgSeed = (): ContactMessage[] => {
  const S = [["Bulk order enquiry for office gifting", "We are planning to order 120 gift hampers for our team. Do you offer corporate pricing and custom branding?"], ["Partnership proposal", "I run a food blog with 80k followers and would love to collaborate on a review series."], ["Feedback on the new website", "The new checkout is far quicker. One suggestion: show the delivery date earlier."], ["Franchise opportunities", "Are you open to franchise partners in Coimbatore? Happy to share my retail background."], ["Issue with my loyalty points", "My points balance dropped by 400 after a return that was not mine."], ["Press interview request", "I write for a business daily and would like 20 minutes with your founder."], ["Product suggestion", "Please stock more millet-based snacks. Several of us in the neighbourhood want them."], ["Question about warranty", "Does the 2 year warranty on the air fryer cover the heating element?"], ["Wholesale pricing", "I own a small shop and want to buy your spices in bulk. What is the minimum order?"], ["Delivery experience", "Just wanted to say the delivery executive was wonderful and went out of his way to help."], ["Unsubscribe request", "Please stop sending promotional emails to this address."], ["Event stall invitation", "We are hosting a food festival in March. Would you like a stall?"]];
  const r = rng(618);
  return Array.from({ length: 22 }, (_, i) => {
    const [subject, message] = S[i % S.length], name = NAMES[(i * 7 + 2) % NAMES.length], replied = r.chance(0.3);
    return {
      id: "MSG-" + (1001 + i), name, email: emailOf(name), subject: i >= S.length ? subject + " (2)" : subject, message,
      read: replied || r.chance(0.55), starred: r.chance(0.15), archived: r.chance(0.12),
      replies: replied ? [{ from: "agent", name: "Support", text: "Thanks for getting in touch. We have shared this with the right team and will reply within one working day.", at: isoAgo(0, r.int(1, 30)) }] : [],
      createdAt: isoAgo(0, r.int(1, 24 * 12)),
    };
  });
};

const markRead = (r: ContactMessage) => { r.read = true; };
const addReply = (r: ContactMessage, text: string) => { r.replies.push({ from: "agent", name: "You", text, at: new Date().toISOString() }); r.read = true; };

function MsgDetail({ r, api }: { r: ContactMessage; api: ListApi<ContactMessage> }) {
  // opening an unread message marks it read (the original does this when the drawer renders)
  useEffect(() => {
    if (r.read) return;
    markRead(r); api.save(); api.refresh();
  });
  const send = (text: string) => {
    addReply(r, text);
    api.save(); api.refresh(); api.toast("Reply sent");
  };
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <Person name={r.name} sub={r.email} />
        <div className="flex gap-1.5">{r.starred && <Chip tone="gold">★ Starred</Chip>}{r.archived && <Chip>Archived</Chip>}</div>
      </div>
      <div><h3 className="text-base font-extrabold leading-snug text-ink">{r.subject}</h3><p className="mt-1 text-xs text-muted">{"Received " + fmtDateTime(r.createdAt)}</p></div>
      <Thread msgs={[{ from: "customer", name: r.name, text: r.message, at: r.createdAt }, ...r.replies]} />
      <ReplyBox placeholder={"Reply to " + r.name + "…"} onSend={send} />
    </>
  );
}

const toggle = (key: "starred" | "read" | "archived", on: string, off: string) => (r: ContactMessage, a: ListApi<ContactMessage>) => {
  r[key] = !r[key];
  a.toast(r[key] ? on : off, "info");
};

const cfg: ListConfig<ContactMessage> = {
  group: "support", current: "contactMessages", key: "contact-messages", seed: msgSeed, idPrefix: "MSG-", idStart: 1001, title: "Contact Messages", icon: "ti-mail", singular: "message",
  desc: "Read and answer enquiries from your storefront contact form.", addLabel: "Log message",
  defaults: { read: false, starred: false, archived: false }, select: true,
  kpis: (rows) => {
    const inbox = rows.filter((r) => !r.archived), rep = rows.filter((r) => r.replies.length).length;
    return [
      kp("Inbox", inbox.length, "ti-inbox", "gold", "Not archived", { trend: trend(61) }),
      kp("Unread", inbox.filter((r) => !r.read).length, "ti-mail", "clay", "Waiting for you", { trend: trend(62) }),
      kp("Starred", rows.filter((r) => r.starred).length, "ti-star", "sky", "Marked important", { trend: trend(63) }),
      kp("Reply rate", rows.length ? Math.round((rep / rows.length) * 100) : 0, "ti-message-reply", "sage", plural(rep, "message") + " answered", { suffix: "%", trend: trend(64) }),
    ];
  },
  tabs: [["inbox", "Inbox", (r) => !r.archived], ["unread", "Unread", (r) => !r.read && !r.archived], ["starred", "Starred", (r) => r.starred], ["archived", "Archived", (r) => r.archived]],
  search: (r) => [r.name, r.email, r.subject, r.message].join(" "),
  sorts: [["new", "Newest", (a, b) => b.createdAt.localeCompare(a.createdAt)], ["old", "Oldest", (a, b) => a.createdAt.localeCompare(b.createdAt)], ["name", "Sender A-Z", (a, b) => a.name.localeCompare(b.name)]],
  columns: [
    {
      label: "Sender",
      cell: (r, c) => c.link(r, (
        <div className="flex items-center gap-3">
          {r.read ? <span className="size-2 shrink-0" /> : <span className="size-2 shrink-0 rounded-full bg-primary" title="Unread" />}
          <Avatar name={r.name} />
          <div className="min-w-0">
            <p className={`truncate text-[13px] ${r.read ? "font-semibold" : "font-extrabold"} text-ink`}>{r.starred && <><span className="text-amber-500" aria-label="Starred">★</span> </>}{r.name}</p>
            <p className="truncate text-[11px] text-muted">{r.email}</p>
          </div>
        </div>
      )),
    },
    { label: "Message", cell: (r) => <div className="min-w-0 max-w-[24rem]"><p className={`truncate text-[13px] ${r.read ? "text-ink" : "font-bold text-ink"}`}>{r.subject}</p><p className="truncate text-[11px] text-muted">{r.message}</p></div> },
    { label: "Status", cell: (r) => (r.archived ? <Chip>Archived</Chip> : r.replies.length ? <Pill label="Replied" tone="success" /> : r.read ? <Pill label="Read" tone="muted" /> : <Pill label="New" tone="info" />) },
    { label: "Received", cell: (r) => <span className="text-xs text-muted">{ago(r.createdAt)}</span> },
  ],
  detailTitle: () => "Message",
  detail: (r, api) => <MsgDetail key={r.id} r={r} api={api} />,
  form: {
    title: "Log message", sub: "Add an enquiry received by phone or in person.",
    fields: [
      { name: "name", label: "Sender name", required: true, max: 60 },
      { name: "email", label: "Email", type: "email", required: true },
      { name: "subject", label: "Subject", required: true, max: 120, col: 2 },
      { name: "message", label: "Message", type: "textarea", required: true, rows: 4, max: 800, col: 2 },
    ],
  },
  onSave: (r, isNew) => { if (isNew) r.replies = []; },
  actions: [
    { id: "star", icon: "ti-star", label: "Star or unstar", run: toggle("starred", "Starred", "Star removed") },
    { id: "read", icon: "ti-mail-opened", label: "Mark read or unread", run: toggle("read", "Marked as read", "Marked as unread") },
    { id: "arch", icon: "ti-archive", label: "Archive or restore", run: toggle("archived", "Archived", "Moved back to inbox") },
  ],
  bulk: [{ id: "read", label: "Mark read", icon: "ti-mail-opened", set: { read: true } }, { id: "unread", label: "Mark unread", icon: "ti-mail", set: { read: false } }, { id: "arch", label: "Archive", icon: "ti-archive", set: { archived: true } }],
  export: [["ID", (r) => r.id], ["Name", (r) => r.name], ["Email", (r) => r.email], ["Subject", (r) => r.subject], ["Message", (r) => r.message], ["Received", (r) => r.createdAt]],
};

export default function ContactMessages() {
  return <EngineListPage cfg={cfg} />;
}
