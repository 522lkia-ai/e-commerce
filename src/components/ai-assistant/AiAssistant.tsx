import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { BlockView } from "./ReplyView";
import { countWords, replyDelay } from "./util";
import type { Msg, Reply } from "./types";

/* Dreams AI: floating store assistant, bottom right (template partials/ai-assistant.html + assets/js/assistant.js).
   Mounted by AppLayout only, so it is on every admin-shell page but not on auth or POS pages (the template includes it on
   pos.html through the sidebar partial, but hides it there with `body[data-js="pos"] .aib { display: none }`).
   The answer logic (./logic) is lazy-loaded when the browser is idle or on the first open, like the template's loader.
   The conversation is kept in sessionStorage, so it survives moving between pages in the same tab. */

type Logic = typeof import("./logic");
let ready: Promise<Logic> | null = null;
function loadLogic(): Promise<Logic> {
  if (!ready) {
    ready = import("./logic").catch((e: unknown) => { ready = null; console.error("Dreams AI failed to load", e); throw e; });
  }
  return ready;
}

const SS_KEY = "dreams-pos:aib";
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const timedGreeting = (user: string) => { const h = new Date().getHours(); return `${h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}, ${user}`; };

interface Saved { open: boolean; msgs: Msg[] }
function readSaved(): Saved {
  try {
    const s = JSON.parse(sessionStorage.getItem(SS_KEY) || "null") as Partial<Saved> | null;
    if (s && Array.isArray(s.msgs)) return { open: !!s.open, msgs: s.msgs };
  } catch { /* storage unavailable */ }
  return { open: false, msgs: [] };
}

const SUGGEST = [
  { tone: "gold", icon: "ti-chart-line", title: "Sales this week", sub: "Revenue, orders and trend", q: "How are sales this week?" },
  { tone: "clay", icon: "ti-package", title: "Low stock", sub: "What to reorder first", q: "Which products are low on stock?" },
  { tone: "sky", icon: "ti-truck-delivery", title: "Orders to ship", sub: "New, pending and packing", q: "Which orders need attention?" },
  { tone: "sage", icon: "ti-trophy", title: "Best sellers", sub: "Top products by revenue", q: "What are my best selling products?" },
];

type Vars = CSSProperties & Record<`--${string}`, string>;
type ScrollReq = { kind: "bottom" } | { kind: "msg"; id: number } | null;

export default function AiAssistant({ user = "Admin" }: { user?: string }) {
  const [initial] = useState(() => {
    const saved = readSaved();
    const firstNew = saved.msgs.reduce((m, x) => Math.max(m, x.id), 0) + 1;
    return { ...saved, firstNew, anim: saved.open && !reduceMotion() ? "is-in" : "" };
  });
  const [open, setOpen] = useState(initial.open);
  const [shown, setShown] = useState(initial.open);
  const [anim, setAnim] = useState(initial.anim);
  const [msgs, setMsgs] = useState<Msg[]>(initial.msgs);
  const [busy, setBusy] = useState(false);
  const [text, setText] = useState("");
  const [greet, setGreet] = useState(`Hello, ${user}`);
  const [streamId, setStreamId] = useState<number | null>(null);

  const fabRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const openRef = useRef(initial.open);
  const busyRef = useRef(false);
  const idRef = useRef(initial.firstNew);
  const scrollReq = useRef<ScrollReq>(null);

  /* load the answer logic when the browser is idle; the greeting switches to the time of day once it is in */
  useEffect(() => {
    let alive = true;
    const go = () => { loadLogic().then(() => { if (alive) setGreet(timedGreeting(user)); }).catch(() => { /* logged in loadLogic */ }); };
    let cancel: () => void;
    if ("requestIdleCallback" in window) { const h = window.requestIdleCallback(go, { timeout: 2500 }); cancel = () => window.cancelIdleCallback(h); }
    else { const h = setTimeout(go, 1200); cancel = () => clearTimeout(h); }
    return () => { alive = false; cancel(); };
  }, [user]);

  /* session memory */
  useEffect(() => {
    try { sessionStorage.setItem(SS_KEY, JSON.stringify({ open, msgs })); } catch { /* storage unavailable */ }
  }, [open, msgs]);

  /* jump to the latest message when the panel opens */
  useEffect(() => {
    const log = logRef.current;
    if (open && log) log.scrollTop = log.scrollHeight;
  }, [open]);

  /* scroll requests made by ask(): to the bottom for the question, to the start of a long reply */
  useEffect(() => {
    const log = logRef.current, req = scrollReq.current;
    if (!log || !req) return;
    scrollReq.current = null;
    const behavior: ScrollBehavior = reduceMotion() ? "auto" : "smooth";
    if (req.kind === "bottom") { log.scrollTo({ top: log.scrollHeight, behavior }); return; }
    const el = log.querySelector<HTMLElement>(`[data-msg="${req.id}"]`);
    if (el) log.scrollTo({ top: Math.min(el.offsetTop - 10, log.scrollHeight - log.clientHeight), behavior });
  }, [msgs, busy]);

  /* ---- open / close ---- */
  function openPanel(focus = true) {
    if (openRef.current) return;
    openRef.current = true;
    setOpen(true);
    setShown(true);
    setAnim(reduceMotion() ? "" : "is-in");
    if (focus) setTimeout(() => inputRef.current?.focus({ preventScroll: true }), reduceMotion() ? 0 : 140);
  }
  function finishClose() {
    if (!openRef.current) { setShown(false); setAnim(""); }
  }
  function closePanel(returnFocus = true) {
    if (!openRef.current) return;
    openRef.current = false;
    setOpen(false);
    if (reduceMotion()) finishClose();
    else { setAnim("is-out"); setTimeout(finishClose, 320); }
    if (returnFocus) fabRef.current?.focus({ preventScroll: true });
  }
  function onFab() {
    loadLogic().then(() => { if (openRef.current) closePanel(); else openPanel(); }).catch(() => { /* logged in loadLogic */ });
  }
  function onRootKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape" && openRef.current) { e.stopPropagation(); closePanel(); }
  }

  function reset() {
    if (busyRef.current) return;
    setMsgs([]);
    setStreamId(null);
    if (ready) setGreet(timedGreeting(user));
    inputRef.current?.focus({ preventScroll: true });
  }

  /* ---- composer ---- */
  function autosize(el: HTMLTextAreaElement) { el.style.height = "auto"; el.style.height = Math.min(el.scrollHeight, 120) + "px"; }

  async function ask(raw: string) {
    const q = String(raw || "").trim().slice(0, 400);
    if (!q || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    const userId = idRef.current++;
    setMsgs((m) => [...m, { id: userId, role: "user", text: q }]);
    setText("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    scrollReq.current = { kind: "bottom" };

    let logic: Logic;
    try { logic = await loadLogic(); } catch { busyRef.current = false; setBusy(false); return; }
    let reply: Reply;
    try { reply = logic.answer(q); } catch (err) { console.error(err); reply = logic.errorReply(); }
    const wait = reduceMotion() ? 120 : replyDelay(q);
    setTimeout(() => {
      const id = idRef.current++;
      setMsgs((m) => [...m, { id, role: "bot", reply, time: logic.clock() }]);
      scrollReq.current = { kind: "msg", id };
      // word-by-word reveal of the first paragraph; the cards under it fade in once the text has landed
      const lead = reply.blocks.find((x) => x.t === "lead");
      if (!reduceMotion() && lead) {
        setStreamId(id);
        setTimeout(() => setStreamId((s) => (s === id ? null : s)), Math.min(countWords(lead.r), 60) * 24 + 450);
      }
      busyRef.current = false;
      setBusy(false);
    }, wait);
  }

  const last = msgs[msgs.length - 1];

  return (
    <div className={`aib${open ? " is-open" : ""}`} onKeyDown={onRootKey}>
      <section
        id="aib-panel"
        className={`aib-panel${anim ? " " + anim : ""}`}
        role="dialog"
        aria-modal="false"
        aria-labelledby="aib-title"
        hidden={!shown}
        onAnimationEnd={(e) => { if (e.target === e.currentTarget && e.animationName === "aib-out") finishClose(); }}
      >
        <header className="aib-head">
          <span className="aib-avatar" aria-hidden="true"><i className="ti ti-sparkles"></i></span>
          <div className="min-w-0 flex-1">
            <p id="aib-title" className="aib-name">Dreams AI <span className="aib-tag">Beta</span></p>
            <p className="aib-status"><span className="aib-live" aria-hidden="true"></span>Online · reads your live store data</p>
          </div>
          <button type="button" className="aib-hbtn" title="New chat" aria-label="Start a new chat" onClick={reset}><i className="ti ti-message-plus"></i></button>
          <button type="button" className="aib-hbtn" title="Close" aria-label="Close assistant" onClick={() => closePanel()}><i className="ti ti-chevron-down"></i></button>
        </header>

        <div className="aib-log" aria-live="polite" ref={logRef}>
          {msgs.length === 0 ? (
            <div className="aib-hello">
              <span className="aib-orb" aria-hidden="true"><i className="ti ti-sparkles"></i></span>
              <p className="aib-hello-title">{greet}</p>
              <p className="aib-hello-sub">I'm your store copilot. Ask me about sales, orders, stock or customers. I read the same data as your dashboard.</p>
              <p className="aib-label">Try asking</p>
              <div className="aib-suggest">
                {SUGGEST.map((s) => (
                  <button key={s.q} type="button" className={`aib-sug tone-${s.tone}`} onClick={() => void ask(s.q)}>
                    <span className="aib-sug-ico"><i className={`ti ${s.icon}`}></i></span><b>{s.title}</b><small>{s.sub}</small>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {msgs.map((m) => {
            const restored = m.id < initial.firstNew;
            if (m.role === "user") {
              return <div key={m.id} data-msg={m.id} className={`aib-msg is-user${restored ? " no-anim" : ""}`}><div className="aib-bubble">{m.text}</div></div>;
            }
            const lead = m.reply.blocks.find((x) => x.t === "lead");
            const style: Vars | undefined = !restored && lead ? { "--after": Math.min(countWords(lead.r), 60) * 24 + "ms" } : undefined;
            const chips = m === last && m.reply.chips?.length ? m.reply.chips : null;
            return [
              <div key={m.id} data-msg={m.id} className={`aib-msg is-bot${restored ? " no-anim" : ""}`} style={style}>
                <span className="aib-msg-ava" aria-hidden="true"><i className="ti ti-sparkles"></i></span>
                <div className={`aib-bubble${m.reply.rich === false ? "" : " is-rich"}`}>
                  {m.reply.blocks.map((block, k) => <BlockView key={k} block={block} stream={block.t === "lead" && streamId === m.id} />)}
                  <span className="aib-time">Dreams AI · {m.time}</span>
                </div>
              </div>,
              chips ? (
                <div key={m.id + "-chips"} className={`aib-chips${restored ? " no-anim" : ""}`}>
                  {chips.map(([label, q]) => <button key={q} type="button" className="aib-chip" onClick={() => void ask(q)}>{label}</button>)}
                </div>
              ) : null,
            ];
          })}

          {busy ? (
            <div className="aib-msg is-bot is-typing">
              <span className="aib-msg-ava" aria-hidden="true"><i className="ti ti-sparkles"></i></span>
              <div className="aib-bubble"><span className="aib-dots" aria-label="Dreams AI is typing"><i></i><i></i><i></i></span><span className="aib-thinking">Reading store data</span></div>
            </div>
          ) : null}
        </div>

        <form className="aib-compose" autoComplete="off" onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
          <div className="aib-field">
            <textarea
              ref={inputRef}
              rows={1}
              maxLength={400}
              placeholder="Ask about sales, stock, an order…"
              aria-label="Message Dreams AI"
              value={text}
              onChange={(e) => { setText(e.target.value); autosize(e.currentTarget); }}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(text); } }}
            ></textarea>
            <button type="submit" className="aib-send" aria-label="Send" disabled={busy || !text.trim()}><i className="ti ti-arrow-up"></i></button>
          </div>
          <p className="aib-note"><i className="ti ti-shield-check"></i>Answers come from your store data. Check before acting.</p>
        </form>
      </section>

      <button
        ref={fabRef}
        type="button"
        className="aib-fab"
        aria-controls="aib-panel"
        aria-expanded={open}
        aria-label={open ? "Close Dreams AI assistant" : "Open Dreams AI assistant"}
        onClick={onFab}
      >
        <span className="aib-fab-aura" aria-hidden="true"></span>
        <i className="ti ti-sparkles aib-fab-on" aria-hidden="true"></i>
        <i className="ti ti-x aib-fab-off" aria-hidden="true"></i>
        <span className="aib-fab-tip" aria-hidden="true">Ask Dreams AI</span>
      </button>
    </div>
  );
}
