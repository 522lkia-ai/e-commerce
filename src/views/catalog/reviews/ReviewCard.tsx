import { useState } from "react";
import { Link } from "react-router-dom";
import { avatarFor, img, product as getProduct, type Review } from "@/core/data/catalog";
import { notify } from "@/core/ui/feedback";
import { all_routes } from "@/routes/all_routes";
import { ago, plural } from "@/utils/format";
import Chip from "@/components/ui/Chip";
import Stars from "@/components/ui/Stars";
import Thumb from "@/components/ui/Thumb";

const CANNED: [string, string][] = [
  ["Thank you", "Thank you for the kind words! We’re delighted you love it."],
  ["Apologise", "We’re sorry this didn’t meet your expectations. Please write to support and we’ll make it right."],
  ["Looking into it", "Thanks for flagging this. We’ve shared it with our product team and will follow up shortly."],
];
const AVATAR_BG = ["linear-gradient(135deg,#c98a1b,#e8a93a)", "linear-gradient(135deg,#4f9a6a,#6fd39a)", "linear-gradient(135deg,#4f86b5,#8cc0ec)", "linear-gradient(135deg,#d0643f,#f0a27f)", "linear-gradient(135deg,#8a5fb0,#c4a2e6)"];
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

interface Props {
  r: Review;
  selected: boolean;
  onSelect: (on: boolean) => void;
  onStatus: (status: string) => void;
  onDelete: () => void;
  onReply: (text: string) => void;
}

export default function ReviewCard({ r, selected, onSelect, onStatus, onDelete, onReply }: Props) {
  "use no memo"; // reads the mutable catalog store during render
  const p = getProduct(r.productId);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const src = img(r.avatar || avatarFor(r.name)), bg = AVATAR_BG[r.name.length % AVATAR_BG.length];

  const post = () => {
    const t = text.trim();
    if (t.length < 3) { setBad(true); notify.warn("Write a reply first."); return; }
    onReply(t);
    setOpen(false);
  };

  return (
    <article className={`rev-card ${selected ? "is-selected" : ""}`}>
      <div className="flex gap-3">
        <input type="checkbox" className="cb mt-3" checked={selected} onChange={(e) => onSelect(e.target.checked)} aria-label={`Select review by ${r.name}`} />
        <span className="avatar" style={{ "--s": "2.6rem", "--bg": bg } as React.CSSProperties}>{src ? <img src={src} alt="" /> : initials(r.name)}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <b className="text-[13px] text-ink">{r.name}</b>
            {r.verified && <span className="chip chip-up !text-[10px]"><i className="ti ti-rosette-discount-check" />Verified buyer</span>}
            <span className="text-[11px] text-muted">{r.city} · {ago(r.date)}</span><span className="ml-auto"><Chip status={r.status} /></span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2"><Stars rating={r.rating} /><b className="text-[13px] text-ink">{r.title}</b></div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink/90">{r.body}</p>
          {r.photos > 0 && <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-surface-2 px-2 py-1 text-[11px] text-muted"><i className="ti ti-photo" />{plural(r.photos, "photo")} attached</p>}
          {r.status === "flagged" && r.flagReason && <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-danger/10 px-2.5 py-1.5 text-[11px] font-semibold text-danger"><i className="ti ti-flag" />{r.flagReason}</p>}
          {p && (
            <Link to={`${all_routes.productDetails}?id=${p.id}`} className="mt-3 inline-flex max-w-full items-center gap-2 rounded-xl border border-line px-2 py-1.5 text-[11px] transition hover:border-primary/40 hover:bg-surface-2">
              <Thumb image={p.image} tone={p.tone} icon={p.icon} size="1.7rem" /><span className="truncate font-semibold text-ink">{p.name}</span><i className="ti ti-arrow-up-right text-muted" />
            </Link>
          )}
          {r.reply && !open && (
            <div className="mt-3 rounded-2xl border-l-[3px] border-primary bg-primary/5 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-primary"><i className="ti ti-corner-down-right" />Store reply<span className="font-normal text-muted">· {ago(r.reply.at)}</span></p>
              <p className="mt-1 text-xs leading-relaxed text-ink">{r.reply.text}</p>
            </div>
          )}
          {open && (
            <div className="mt-3 rounded-2xl border border-line bg-surface-2/60 p-3">
              <label className="sr-only" htmlFor={`rp-${r.id}`}>Your reply to {r.name}</label>
              <textarea id={`rp-${r.id}`} className={`fld ${bad ? "is-invalid" : ""}`} rows={3} maxLength={400} autoFocus placeholder="Write a reply that will appear under this review…" value={text}
                onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)} onChange={(e) => { setText(e.target.value); setBad(false); }} />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-muted">Quick replies:</span>
                {CANNED.map(([l, t]) => <button key={l} type="button" className="vchip !py-1 !text-[11px]" onClick={() => { setText(t); setBad(false); }}>{l}</button>)}
                <span className="ml-auto flex gap-2">
                  <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={() => setOpen(false)}>Cancel</button>
                  <button type="button" className="btn-primary !rounded-lg !px-3 !py-1.5" onClick={post}><i className="ti ti-send" />Post reply</button>
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
        <span className="mr-auto inline-flex items-center gap-1.5 text-[11px] text-muted"><i className="ti ti-thumb-up" />{r.helpful} found this helpful</span>
        {r.status !== "approved" && <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={() => onStatus("approved")}><i className="ti ti-check text-emerald-600" />{r.status === "flagged" ? "Dismiss flag" : r.status === "rejected" ? "Restore" : "Approve"}</button>}
        {(r.status === "pending" || r.status === "approved" || r.status === "flagged") && <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={() => onStatus("rejected")}><i className="ti ti-x text-orange-700" />Reject</button>}
        {r.status === "approved" && <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={() => onStatus("flagged")}><i className="ti ti-flag text-amber-600" />Flag</button>}
        {(r.status === "approved" || r.status === "flagged") && <button type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" onClick={() => { setText(r.reply ? r.reply.text : ""); setBad(false); setOpen(true); }}><i className="ti ti-message-reply" />{r.reply ? "Edit reply" : "Reply"}</button>}
        <button type="button" className="ibtn is-danger" onClick={onDelete} aria-label={`Delete review by ${r.name}`} title="Delete"><i className="ti ti-trash" /></button>
      </div>
    </article>
  );
}
