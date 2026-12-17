import { useState, type ReactNode } from "react";
import ModuleHero from "./ModuleHero";
import KpiCards, { type Kpi } from "@/components/ui/KpiCards";
import type { RouteKey } from "@/routes/all_routes";
import type { ModuleGroupKey } from "@/utils/moduleNav";

const SPAN: Record<number, string> = { 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4", 6: "lg:col-span-6" };

export interface DashBlockProps {
  span?: 2 | 3 | 4 | 6;
  title: string;
  sub?: string;
  right?: ReactNode;
  children: ReactNode;
  /** Off for live pages that re-render often, so the entry animation does not flicker. */
  animate?: boolean;
}

/** One card in the dashboard grid. */
export function DashBlock({ span = 3, title, sub, right, children, animate = true }: DashBlockProps) {
  return (
    <section className={`oc ${animate ? "rise" : ""} p-5 ${SPAN[span]}`} style={{ minWidth: 0 }}>
      <div className="oc-head">
        <div>
          <h2 className="oc-title">{title}</h2>
          {sub && <p className="text-[11px] text-muted">{sub}</p>}
        </div>
        {right}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export type Range = [value: string, label: string];

interface DashPageProps {
  group: ModuleGroupKey;
  routeKey: RouteKey;
  title: string;
  description: string;
  icon: string;
  ranges: Range[];
  kpis: (range: number) => Kpi[];
  /** Render the blocks for the chosen range. */
  children: (range: number) => ReactNode;
  animate?: boolean;
  /** Optional id for the block grid; `"blocks"` picks up the template's `#blocks { align-items: start }` rule. */
  gridId?: string;
}

/** Module hero + range switch + Print + KPI row + block grid, shared by the dashboard report pages. */
export default function DashPage({ group, routeKey, title, description, icon, ranges, kpis, children, animate = true, gridId }: DashPageProps) {
  const [range, setRange] = useState(Number(ranges[0][0]));
  return (
    <div className="space-y-5">
      <ModuleHero group={group} current={routeKey} title={title} description={description} icon={icon} />
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="seg" role="group" aria-label="Date range">
            {ranges.map(([value, label]) => {
              const active = Number(value) === range;
              return (
                <button key={value} type="button" aria-pressed={active} className={active ? "is-active" : ""} onClick={() => setRange(Number(value))}>{label}</button>
              );
            })}
          </div>
          <button type="button" className="btn-soft" onClick={() => window.print()}><i className="ti ti-printer" />Print</button>
        </div>
        <KpiCards items={kpis(range)} animate={animate} />
        <div id={gridId} className="grid gap-5 lg:grid-cols-6">{children(range)}</div>
      </div>
    </div>
  );
}
