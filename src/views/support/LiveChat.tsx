"use no memo";
/*
 * Live Chat (`chatPage` in `M_modules_pages_support`): conversation list (search + All/Unread/Online), message thread
 * with typing indicator and simulated customer replies, canned replies, composer (Enter sends), end chat, demo chat.
 * Below lg the list and thread are separate views (back button), as in the original.
 */
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { Avatar, CustomPage, toast, useRevision } from "@/components/engine";
import KpiCards from "@/components/ui/KpiCards";
import Empty from "@/components/ui/Empty";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { CITIES, NAMES, coll, persist, rng } from "@/core/data/mstore";
import { ago, fmtDateTime, plural } from "@/utils/format";
import { isoAgo, kp, trend } from "./shared/helpers";
import { Lines } from "./shared/Thread";

interface ChatMsg { from: "c" | "a"; text: string; at: string }
export interface Chat { id: string; name: string; city: string; online: boolean; unread: number; messages: ChatMsg[]; createdAt: string }

const CANNED: [string, string][] = [["Greeting", "Hi there! Thanks for contacting Dreams POS. How can I help you today?"], ["Check order", "Let me check that for you. Could you share your order number?"], ["Delivery ETA", "Your order is on its way and should arrive within 2 working days."], ["Refund info", "Refunds are processed within 3 to 5 working days to the original payment method."], ["Anything else?", "Is there anything else I can help you with?"], ["Thanks", "Thank you for chatting with us. Have a lovely day!"]];
const CUSTOMER_REPLIES = ["Thanks, that helps a lot!", "Okay, I will wait for the update.", "Could you also check the delivery date for me?", "Perfect, thank you so much.", "It is order 10482, if that helps.", "Can I change the delivery address as well?", "Great, that is all I needed."];

const chatSeed = (): Chat[] => {
  const r = rng(909), opens = ["Hi, I need help with my order.", "Is the white sneaker available in size 9?", "My coupon is not working at checkout.", "Where is my refund?", "Do you deliver to my pincode?", "Can I add an item to an order I just placed?", "The payment page keeps failing.", "Hello! Do you have a gift wrapping option?", "I received a damaged product.", "What are the store timings this Sunday?"];
  return opens.map((first, i) => {
    const name = NAMES[(i * 2 + 1) % NAMES.length], t0 = r.int(5, 600);
    const messages: ChatMsg[] = [{ from: "c", text: first, at: isoAgo(0, 0, t0) }];
    if (i % 3 !== 0) { messages.push({ from: "a", text: r.pick(CANNED)[1], at: isoAgo(0, 0, t0 - 2) }); messages.push({ from: "c", text: r.pick(CUSTOMER_REPLIES), at: isoAgo(0, 0, t0 - 4) }); }
    return { id: "CH-" + (101 + i), name, city: r.pick(CITIES), online: r.chance(0.65), unread: messages[messages.length - 1].from === "c" && r.chance(0.7) ? r.int(1, 3) : 0, messages, createdAt: isoAgo(0, 0, t0) };
  }).sort((a, b) => b.messages[b.messages.length - 1].at.localeCompare(a.messages[a.messages.length - 1].at));
};

const last = (c: Chat) => c.messages[c.messages.length - 1];
const save = () => { if (!persist("chats")) toast("Browser storage is full, so this change will be lost on reload.", "danger"); };
const isMobile = () => window.matchMedia("(max-width:1023px)").matches;

/* Store mutations (outside the component: the chats collection is a live, persisted array). */
function clearUnread(c: Chat) { c.unread = 0; save(); }
function customerReply(c: Chat, countUnread: boolean) {
  c.messages.push({ from: "c", text: CUSTOMER_REPLIES[Math.floor(Math.random() * CUSTOMER_REPLIES.length)], at: new Date().toISOString() });
  if (countUnread) c.unread++;
  save();
}
/** Agent message; the chat moves to the top of the list. */
function agentReply(rows: Chat[], c: Chat, text: string) {
  c.messages.push({ from: "a", text, at: new Date().toISOString() });
  c.unread = 0;
  rows.splice(rows.indexOf(c), 1); rows.unshift(c); save();
}
function addDemoChat(rows: Chat[]): Chat {
  const used = new Set(rows.map((r) => r.name)), name = NAMES.find((n) => !used.has(n)) || NAMES[0];
  const now = new Date().toISOString();
  const c: Chat = { id: "CH-" + (Math.max(100, ...rows.map((r) => parseInt(r.id.slice(3), 10))) + 1), name, city: CITIES[rows.length % CITIES.length], online: true, unread: 1, messages: [{ from: "c", text: "Hi! I have a question about my order.", at: now }], createdAt: now };
  rows.unshift(c); save();
  return c;
}
function removeChat(rows: Chat[], c: Chat) { rows.splice(rows.indexOf(c), 1); save(); }

function Dot({ c }: { c: Chat }) {
  return <span className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface ${c.online ? "bg-emerald-500" : "bg-slate-400"}`} title={c.online ? "Online" : "Offline"} />;
}

interface UiState { sel: string | null; view: "list" | "thread"; q: string; f: "all" | "unread" | "online" }

export default function LiveChat() {
  const [, bump] = useRevision();
  const rows = coll<Chat>("chats", chatSeed);
  const [st, setSt] = useState<UiState>(() => {
    const first = rows[0];
    if (first && first.unread && window.matchMedia("(min-width:1024px)").matches) clearUnread(first);
    return { sel: first ? first.id : null, view: "list", q: "", f: "all" };
  });
  const [typing, setTyping] = useState<ReadonlySet<string>>(() => new Set());
  const [text, setText] = useState("");

  const stRef = useRef(st);
  useEffect(() => { stRef.current = st; });
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const t = timers.current;
    return () => { t.forEach((id) => clearTimeout(id)); t.clear(); };
  }, []);
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => { timers.current.delete(id); fn(); }, ms);
    timers.current.add(id);
  };

  const msgsRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const nearRef = useRef(true);
  const shownId = useRef<string | null>(null);

  const cur = rows.find((c) => c.id === st.sel);

  // keep the thread pinned to the newest message when it was near the bottom, or when another chat opens
  useLayoutEffect(() => {
    const el = msgsRef.current;
    if (!el || !cur) { shownId.current = null; return; }
    if (shownId.current !== cur.id || nearRef.current) el.scrollTop = el.scrollHeight;
    shownId.current = cur.id;
  });
  const onScroll = () => { const el = msgsRef.current; if (el) nearRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; };

  const visible = rows.filter((c) => (st.f === "all" || (st.f === "unread" ? c.unread : c.online)) && (!st.q || (c.name + " " + last(c).text).toLowerCase().includes(st.q.toLowerCase())));

  function select(id: string) {
    const c = rows.find((x) => x.id === id);
    if (c && c.unread) clearUnread(c);
    setSt((s) => ({ ...s, sel: id, view: "thread" }));
    bump();
  }

  function incoming(c: Chat) {
    setTyping((t) => new Set(t).add(c.id));
    later(() => {
      setTyping((t) => { const n = new Set(t); n.delete(c.id); return n; });
      if (!rows.includes(c)) return;
      const s = stRef.current;
      customerReply(c, s.sel !== c.id || (s.view === "list" && isMobile()));
      bump();
    }, 1700 + Math.random() * 900);
  }

  function send(raw: string): boolean {
    const c = cur, t = raw.trim();
    if (!c || !t) return false;
    agentReply(rows, c, t); bump();
    later(() => { if (rows.includes(c)) incoming(c); }, 900);
    return true;
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (send(text)) { setText(""); if (boxRef.current) boxRef.current.style.height = ""; }
  };

  function newChat() {
    select(addDemoChat(rows).id);
  }

  async function endChat() {
    const c = cur;
    if (!c || !(await confirmBox({ title: "End this chat?", message: `The conversation with ${c.name} will be deleted.`, confirm: "End chat" }))) return;
    removeChat(rows, c);
    setSt((s) => ({ ...s, sel: rows[0] ? rows[0].id : null, view: "list" }));
    bump(); toast("Chat ended", "danger");
  }

  const kpis = [
    kp("Active chats", rows.length, "ti-messages", "gold", "Open conversations", { trend: trend(51) }),
    kp("Unread messages", rows.reduce((s, c) => s + c.unread, 0), "ti-mail", "clay", plural(rows.filter((c) => c.unread).length, "chat") + " waiting", { trend: trend(52) }),
    kp("Customers online", rows.filter((c) => c.online).length, "ti-circle-dot", "sage", "Browsing right now", { trend: trend(53) }),
    kp("Avg first reply", 0, "ti-bolt", "sky", "Last 24 hours", { text: "48s", trend: trend(54) }),
  ];
  const mobileList = st.view === "list";
  const disabled = !cur;

  return (
    <CustomPage group="support" current="liveChat" title="Live Chat" icon="ti-messages" desc="Talk to shoppers in real time, with canned replies for the questions you answer every day.">
      <KpiCards items={kpis} />
      <section className="oc rise rise-1 overflow-hidden">
        <div className="grid h-[36rem] lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div id="ch-list-pane" className={`min-h-0 flex-col border-line lg:flex lg:border-r ${mobileList ? "flex" : "hidden"}`}>
            <div className="space-y-2.5 border-b border-line p-3">
              <div className="sfld"><i className="ti ti-search" /><input id="ch-q" type="search" className="fld" placeholder="Search chats…" aria-label="Search conversations" autoComplete="off" value={st.q} onChange={(e) => { const q = e.target.value; setSt((s) => ({ ...s, q })); }} /></div>
              <div className="seg w-full" role="group" aria-label="Filter chats">
                {([["all", "All"], ["unread", "Unread"], ["online", "Online"]] as const).map(([k, l]) => (
                  <button key={k} type="button" data-cf={k} aria-pressed={st.f === k} className={`flex-1 ${st.f === k ? "is-active" : ""}`} onClick={() => setSt((s) => ({ ...s, f: k }))}>{l}</button>
                ))}
              </div>
            </div>
            <ul id="ch-list" className="min-h-0 flex-1 divide-y divide-line overflow-y-auto" aria-label="Conversations">
              {visible.length ? visible.map((c) => {
                const m = last(c), on = c.id === st.sel;
                return (
                  <li key={c.id}>
                    <button type="button" data-chat={c.id} aria-current={on} className={`flex w-full items-center gap-3 px-3.5 py-3 text-left transition hover:bg-surface-2 ${on ? "bg-surface-2" : ""}`} onClick={() => select(c.id)}>
                      <span className="relative shrink-0"><Avatar name={c.name} size="2.5rem" /><Dot c={c} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2"><b className={`truncate text-[13px] ${c.unread ? "text-ink" : "font-semibold text-ink"}`}>{c.name}</b><span className="shrink-0 text-[10px] text-muted">{ago(m.at)}</span></span>
                        <span className="flex items-center justify-between gap-2">
                          <span className={`truncate text-[11px] ${c.unread ? "font-semibold text-ink" : "text-muted"}`}>{m.from === "a" ? "You: " : ""}{m.text}</span>
                          {c.unread > 0 && <span className="grid h-[1.15rem] min-w-[1.15rem] shrink-0 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-white" aria-label={`${c.unread} unread`}>{c.unread}</span>}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              }) : <li className="p-6 text-center text-xs text-muted">{rows.length ? "No conversations match." : "No active chats."}</li>}
            </ul>
          </div>
          <div id="ch-thread-pane" className={`min-h-0 min-w-0 flex-col lg:flex ${mobileList ? "hidden" : "flex"}`}>
            <header id="ch-head" className="flex items-center gap-3 border-b border-line px-4 py-3">
              {cur && (
                <>
                  <button type="button" className="ibtn lg:hidden" data-back aria-label="Back to conversations" onClick={() => setSt((s) => ({ ...s, view: "list" }))}><i className="ti ti-arrow-left" /></button>
                  <span className="relative shrink-0"><Avatar name={cur.name} size="2.4rem" /><Dot c={cur} /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-ink">{cur.name}</p><p className="truncate text-[11px] text-muted">{(cur.online ? "Online" : "Offline") + " · " + cur.city}</p></div>
                  <button type="button" className="ibtn is-danger" data-end aria-label="End and delete chat" title="End chat" onClick={() => void endChat()}><i className="ti ti-trash" /></button>
                </>
              )}
            </header>
            <div id="ch-msgs" ref={msgsRef} onScroll={onScroll} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-surface-2/40 p-4" role="log" aria-live="polite" aria-label="Messages">
              {cur ? (
                <>
                  {cur.messages.map((m, i) => m.from === "a"
                    ? <div key={i} className="flex justify-end"><div className="max-w-[82%]"><p className="rounded-2xl rounded-br-sm border border-primary/30 bg-primary/15 px-3.5 py-2 text-[13px] leading-relaxed text-ink"><Lines text={m.text} /></p><p className="mt-1 text-right text-[10px] text-muted">{fmtDateTime(m.at)}</p></div></div>
                    : <div key={i} className="flex items-end gap-2"><Avatar name={cur.name} size="1.7rem" /><div className="max-w-[82%]"><p className="rounded-2xl rounded-bl-sm bg-surface px-3.5 py-2 text-[13px] leading-relaxed text-ink shadow-sm"><Lines text={m.text} /></p><p className="mt-1 text-[10px] text-muted">{fmtDateTime(m.at)}</p></div></div>)}
                  {typing.has(cur.id) && (
                    <div className="flex items-end gap-2" role="status"><Avatar name={cur.name} size="1.7rem" /><p className="rounded-2xl rounded-bl-sm bg-surface px-3.5 py-2 text-xs italic text-muted shadow-sm">{cur.name.split(" ")[0]} is typing<span className="animate-pulse">…</span></p></div>
                  )}
                </>
              ) : (
                <Empty
                  icon="ti-messages" title="No conversation selected" text="Pick a chat from the list, or start a demo conversation."
                  action={<button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" data-newchat onClick={newChat}><i className="ti ti-plus" />Start demo chat</button>}
                />
              )}
            </div>
            <div className="border-t border-line p-3">
              <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1" aria-label="Canned replies">
                {CANNED.map(([l, t], i) => (
                  <button key={i} type="button" className="chip chip-muted shrink-0 cursor-pointer whitespace-nowrap hover:!bg-surface-2" data-canned={i} onClick={() => { if (disabled) return; setText(t); boxRef.current?.focus(); }}><i className="ti ti-bolt" />{l}</button>
                ))}
              </div>
              <form id="ch-form" ref={formRef} className="flex items-end gap-2" noValidate onSubmit={onSubmit}>
                <label className="sr-only" htmlFor="ch-text">Message</label>
                <textarea
                  id="ch-text" ref={boxRef} className="fld min-h-[2.6rem] flex-1 resize-none" rows={1} maxLength={500} placeholder="Type a reply… (Enter to send)" disabled={disabled}
                  value={text} onChange={(e) => setText(e.target.value)}
                  onInput={(e) => { const el = e.currentTarget; el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 112) + "px"; }}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); formRef.current?.requestSubmit(); } }}
                />
                <button type="submit" className="btn-primary !rounded-xl !px-3.5 !py-2.5" aria-label="Send message" disabled={disabled}><i className="ti ti-send" /></button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </CustomPage>
  );
}
