import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { image_path } from "@/environment";
import { LOADER_MESSAGES } from "./data";
import { LOADER_MS } from "./ready";

const FADE_MS = 650;

/**
 * Overview page loader (template: script.js initLoader). Locks scrolling with `html.pl-lock` while it runs,
 * then fades out, adds `html.is-ready` (cards rise in) and calls `onDone`. The CSS failsafe in style.css hides it at 7 s.
 */
export default function PageLoader({ onDone }: { onDone: () => void }) {
  const [p, setP] = useState(0);
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const [shownMsg, setShownMsg] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("pl-lock");
    let raf = 0;
    let timer = 0;
    const tick = () => {
      // performance.now() counts from navigation start, so the 5 s include page load
      const k = Math.min(1, performance.now() / LOADER_MS);
      setP(1 - Math.pow(1 - k, 2));
      setShownMsg(Math.min(LOADER_MESSAGES.length - 1, Math.floor(k * LOADER_MESSAGES.length)));
      if (k < 1) { raf = requestAnimationFrame(tick); return; }
      setDone(true);
      root.classList.remove("pl-lock");
      root.classList.add("is-ready");
      onDone();
      timer = window.setTimeout(() => setGone(true), FADE_MS);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      root.classList.remove("pl-lock", "is-ready");
    };
  }, [onDone]);

  if (gone) return null;
  return (
    <div id="page-loader" className={`pl${done ? " is-done" : ""}`} style={{ "--p": p.toFixed(3) } as CSSProperties} role="status" aria-live="polite" aria-label="Loading your store">
      <div className="pl-box">
        <div className="pl-stage" aria-hidden="true">
          <svg viewBox="0 0 160 160" className="pl-svg">
            <defs>
              <linearGradient id="pl-bag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6cf77" /><stop offset="1" stopColor="#c98a1b" /></linearGradient>
              <linearGradient id="pl-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0c46a" /><stop offset="1" stopColor="#b9740f" /></linearGradient>
            </defs>
            {/* progress ring: fills over 5 s */}
            <circle cx="80" cy="80" r="72" fill="none" stroke="#ecdcbc" strokeWidth="5" />
            <circle className="pl-ring" cx="80" cy="80" r="72" fill="none" stroke="url(#pl-ring)" strokeWidth="5" strokeLinecap="round" transform="rotate(-90 80 80)" />
            {/* items dropping into the bag, one after another */}
            <g className="pl-drop pl-drop-1"><rect x="70" y="14" width="20" height="16" rx="2" fill="#f3d29b" stroke="#c39250" /><path d="M80 14v16" stroke="#c39250" strokeWidth="2" /></g>
            <g className="pl-drop pl-drop-2"><circle cx="80" cy="22" r="9" fill="#f0c46a" stroke="#b9740f" strokeWidth="1.5" /><text x="80" y="26" textAnchor="middle" fontSize="11" fontWeight="800" fill="#7a4b06" fontFamily="Google Sans Flex, sans-serif">₹</text></g>
            <g className="pl-drop pl-drop-3"><path d="M70 16h14l6 6-6 6H70z" fill="#d0643f" /><circle cx="74" cy="22" r="1.8" fill="#fff" /></g>
            {/* bag */}
            <g className="pl-bag">
              <ellipse cx="80" cy="128" rx="30" ry="4" fill="#c98a1b" opacity="0.18" />
              <path d="M62 66a18 18 0 0 1 36 0" fill="none" stroke="#3a2f1f" strokeWidth="4" strokeLinecap="round" />
              <path d="M50 64h60l5 56a6 6 0 0 1-6 6H51a6 6 0 0 1-6-6z" fill="url(#pl-bag)" />
              <path d="M50 64h60l1 10H49z" fill="#b9740f" opacity="0.35" />
              <circle cx="80" cy="97" r="11" fill="#fffaf0" />
              <text x="80" y="102" textAnchor="middle" fontSize="14" fontWeight="900" fill="#c98a1b" fontFamily="Google Sans Flex, sans-serif">D</text>
            </g>
            {/* sparkles */}
            <path className="pl-spark pl-spark-1" d="M36 50l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#e8a93a" />
            <path className="pl-spark pl-spark-2" d="M124 44l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#4f9a6a" />
            <path className="pl-spark pl-spark-3" d="M128 104l1.4 3.4 3.4 1.4-3.4 1.4-1.4 3.4-1.4-3.4-3.4-1.4 3.4-1.4z" fill="#d0643f" />
          </svg>
        </div>
        <p className="pl-brand"><span className="brand-word flex h-9"><img className="logo-for-light" src={`${image_path}/logo.png`} alt="Dreams POS" /><img className="logo-for-dark" src={`${image_path}/logo-white.png`} alt="Dreams POS" /></span></p>
        <p className="pl-msgs">{LOADER_MESSAGES.map((m, i) => <span key={m} className={i === shownMsg ? "is-on" : undefined}>{m}</span>)}</p>
        <div className="pl-bar" aria-hidden="true"><span /></div>
        <p className="pl-pct"><b>{Math.round(p * 100)}</b>%</p>
      </div>
    </div>
  );
}
