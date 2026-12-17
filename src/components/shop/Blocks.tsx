"use no memo";
import type { ReactNode } from "react";
import { ago, fmtDateTime } from "@/utils/format";
import type { TimelineEvent, TrackEvent } from "@/core/data/shop";

/** Small tinted stat box used in drawers: label on top, value below. */
export function Metric({ label, value, tone = "gold", icon = "" }: { label: string; value: ReactNode; tone?: string; icon?: string }) {
  return (
    <div className={`row-tint tone-${tone} py-2.5 text-center`}>
      <dt className="text-[10px] text-muted">{icon && <><i className={`ti ${icon}`} />{" "}</>}{label}</dt>
      <dd className="text-sm font-extrabold tabular-nums text-ink">{value}</dd>
    </div>
  );
}

/** Grid wrapper for Metric tiles (a <dl>). */
export const MetricGrid = ({ children, cols = 3 }: { children: ReactNode; cols?: 2 | 3 | 4 }) => (
  <dl className={`grid gap-2 ${cols === 2 ? "grid-cols-2" : cols === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>{children}</dl>
);

/** Two-column definition list for drawers. Falsy rows are skipped, so `cond && ["Label", value]` works. */
export function DefList({ rows }: { rows: (readonly [string, ReactNode] | false | null | undefined | "" | 0)[] }) {
  return (
    <dl className="divide-y divide-line rounded-2xl border border-line text-xs">
      {rows.filter((r): r is readonly [string, ReactNode] => !!r).map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-4 px-3.5 py-2.5">
          <dt className="shrink-0 text-muted">{k}</dt>
          <dd className="min-w-0 text-right font-semibold text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Drawer section with an uppercase heading and optional right-hand aside. */
export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Vertical timeline. Events are order timeline events or tracking events (`loc`); `icons` maps status -> icon (ORDER_ICONS / TRACK_ICONS). */
export function Timeline({ events, icons = {} }: { events: (TimelineEvent | TrackEvent)[]; icons?: Record<string, string> }) {
  return (
    <ol className="tl">
      {events.map((e, i) => {
        const loc = "loc" in e ? e.loc : "";
        const label = "label" in e ? e.label : "";
        return (
          <li key={i} className={i === events.length - 1 ? "is-last" : ""}>
            <span className="tl-dot"><i className={`ti ${icons[e.status] || "ti-point"}`} /></span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink">{label || e.note}</p>
              {loc
                ? <p className="text-[11px] text-muted">{loc}{e.note && label ? " · " + e.note : ""}</p>
                : e.note && label ? <p className="text-[11px] text-muted">{e.note}</p> : null}
              <p className="text-[10.5px] text-muted/80">{fmtDateTime(e.at)} · {ago(e.at)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
