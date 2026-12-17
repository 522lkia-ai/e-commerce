"use no memo";
/* Conversation bubbles and the reply box shared by the ticket and contact-message drawers (`thread` / `replyBox` in the original). */
import { Fragment, useRef, useState, type ReactNode } from "react";
import { Avatar } from "@/components/engine";
import { fmtDateTime } from "@/utils/format";
import type { ThreadMsg } from "./helpers";

/** Text with "\n" shown as line breaks. */
export function Lines({ text }: { text: string }) {
  const parts = String(text).split("\n");
  return <>{parts.map((p, i) => <Fragment key={i}>{i > 0 && <br />}{p}</Fragment>)}</>;
}

export function Thread({ msgs }: { msgs: ThreadMsg[] }) {
  return (
    <ol className="space-y-3" aria-label="Conversation">
      {msgs.map((m, i) => m.from === "agent"
        ? (
          <li key={i} className="flex justify-end">
            <div className="max-w-[85%]">
              <div className="rounded-2xl rounded-tr-sm border border-primary/30 bg-primary/15 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink"><Lines text={m.text} /></div>
              <p className="mt-1 text-right text-[10px] text-muted">{(m.name || "Support") + " · " + fmtDateTime(m.at)}</p>
            </div>
          </li>
        )
        : (
          <li key={i} className="flex gap-2.5">
            <Avatar name={m.name || "Customer"} size="1.9rem" />
            <div className="max-w-[85%]">
              <div className="rounded-2xl rounded-tl-sm bg-surface-2 px-3.5 py-2.5 text-[13px] leading-relaxed text-ink"><Lines text={m.text} /></div>
              <p className="mt-1 text-[10px] text-muted">{(m.name || "Customer") + " · " + fmtDateTime(m.at)}</p>
            </div>
          </li>
        ))}
    </ol>
  );
}

/** Reply textarea + Send button. `onSend` gets the trimmed text; an empty reply shows the original error. */
export function ReplyBox({ placeholder, extra, onSend }: { placeholder: string; extra?: ReactNode; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  const send = () => {
    const t = text.trim();
    if (!t) { setError("Write a reply before sending."); box.current?.focus(); return; }
    setError("");
    onSend(t);
    setText("");
    requestAnimationFrame(() => box.current?.focus());
  };
  return (
    <div data-field data-invalid={error ? true : undefined} className="space-y-2 rounded-2xl border border-line p-3">
      <label className="fld-label" htmlFor="reply-box">Reply</label>
      <textarea
        ref={box} id="reply-box" data-reply-text className={"fld" + (error ? " is-invalid" : "")} rows={3} maxLength={800} placeholder={placeholder}
        aria-invalid={error ? "true" : "false"} value={text} onChange={(e) => { setText(e.target.value); setError(""); }}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {extra}
        <button type="button" className="btn-primary !rounded-xl !px-3.5 !py-2" data-send-reply onClick={send}><i className="ti ti-send" />Send reply</button>
      </div>
      {error && <p className="fld-error" role="alert">{error}</p>}
    </div>
  );
}
