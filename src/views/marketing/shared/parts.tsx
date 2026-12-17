"use no memo";
/** Small cells shared by the marketing pages (copy button, progress track, date range). */
import type { CSSProperties } from "react";
import { fmtDate } from "@/utils/format";
import { copyAndToast } from "./helpers";

export function CopyBtn({ text, label = "Copy" }: { text: string; label?: string }) {
  return (
    <button type="button" className="ibtn !size-6 !text-sm" aria-label={`${label} ${text}`} title={label} onClick={() => void copyAndToast(text)}>
      <i className="ti ti-copy" />
    </button>
  );
}

export function TrackBar({ p, tone }: { p: number; tone?: string }) {
  return (
    <div className="track" style={tone ? ({ "--tone": tone } as CSSProperties) : undefined}>
      <span style={{ width: `${Math.max(0, Math.min(100, p))}%` }} />
    </div>
  );
}

export const DateRange = ({ a, b }: { a: string; b: string }) => <p className="whitespace-nowrap text-xs font-semibold text-ink">{fmtDate(a)} – {fmtDate(b)}</p>;
