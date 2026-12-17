/**
 * Engine helpers: typed React versions of the small builders `M_modules_engine` hands to every page
 * (pill, avatar, person, cellTitle, iconTile, card, wave, switchRow, charts, toast).
 *
 *   <Pill label="published" />              status pill, tone picked from the word (or tone="success")
 *   <Person name="Meera Iyer" sub="Author" />  <Avatar name=… />  <CellTitle title=… sub=… />
 *   <IconTile icon="ti-photo" tone="sage" size="2.25rem" />
 *   <Chip tone="sky">Home hero</Chip>        plain `.chip chip-<tone>`
 *   <Block span={3} title="Sales" sub="Last 7 days" right={…}>{chart}</Block>   dashboard card (`oc` section + card())
 *   <EngineCard title sub right>{…}</EngineCard>                              card() body only (oc-head + content)
 *   (initials, wave and toast live in ./util)
 *   LineChart, BarChart, Donut, HBars, Funnel, PALETTE   (re-exported from components/charts)
 *   SwitchRow                                (re-exported from ./fields)
 */
import type { ReactNode } from "react";

export { default as Pill } from "@/components/ui/Pill";
export { default as Person, Avatar, CellTitle, IconTile } from "@/components/ui/Person";
export { LineChart, BarChart, Donut, HBars, Funnel } from "@/components/charts/SvgCharts";
export { PALETTE } from "@/components/charts/palette";
export { SwitchRow } from "./fields";

/** `.chip chip-<tone>` (muted, sky, up, down, gold …). */
export function Chip({ tone = "muted", children }: { tone?: string; children: ReactNode }) {
  return <span className={`chip chip-${tone}`}>{children}</span>;
}

/** Small grey line used under cell values. */
export function Sub({ children }: { children: ReactNode }) {
  return <span className="text-[11px] text-muted">{children}</span>;
}

/** Card body of the engine's card(): head (title, sub, right slot) and a centred content area. */
export function EngineCard({ title, sub, right, children }: { title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="oc-head">
        <div>
          <h2 className="oc-title">{title}</h2>
          {sub && <p className="text-[11px] text-muted">{sub}</p>}
        </div>
        {right}
      </div>
      <div className="mt-4 flex flex-1 flex-col justify-center">{children}</div>
    </>
  );
}

const SPAN: Record<number, string> = { 2: "lg:col-span-2", 3: "lg:col-span-3", 4: "lg:col-span-4", 6: "lg:col-span-6" };

/** One dashboard block (`<section class="oc rise flex flex-col p-5 lg:col-span-N">` + card()). Put blocks in a `grid gap-5 lg:grid-cols-6`. */
export function Block({ span = 3, title, sub, right, index = 0, children }: { span?: 2 | 3 | 4 | 6; title: string; sub?: string; right?: ReactNode; index?: number; children: ReactNode }) {
  return (
    <section className={`oc rise flex flex-col p-5 ${SPAN[span]}`} style={{ animationDelay: `${index * 50}ms`, minWidth: 0 }}>
      <EngineCard title={title} sub={sub} right={right}>{children}</EngineCard>
    </section>
  );
}
