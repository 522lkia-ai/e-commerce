"use no memo";
/**
 * CustomPage: React port of the module engine's customPage(cfg): the standard hero/shell with free-form page content.
 * Build the body from the engine helpers (./helpers: Pill, Person, Avatar, IconTile, Chip, Block, EngineCard, wave,
 * SwitchRow, LineChart, BarChart, Donut, HBars, Funnel; ./fields: FieldControl, toRaw, readFields, validateFields)
 * and the mstore data helpers (coll, persist, settings, persistSettings, nextId).
 *
 *   export default function LiveChat() {
 *     const rev = useRevision();                               // bump() after persist() so reads of coll() refresh
 *     const chats = coll("chats", seed);
 *     return (
 *       <CustomPage group="support" current="liveChat" title="Live Chat" desc="…" icon="ti-messages"
 *         actions={[{ id: "new", label: "New chat", icon: "ti-plus", primary: true, run: () => … }]}>
 *         <div className="grid gap-5 lg:grid-cols-6"><Block span={4} title="Queue">…</Block></div>
 *       </CustomPage>
 *     );
 *   }
 *
 * Pages reading mutable mstore objects during render should carry "use no memo" and re-render through useRevision() (./useRevision).
 */
import type { ReactNode } from "react";
import EngineShell from "./EngineShell";
import type { HeroAction, ShellProps } from "./types";

export default function CustomPage({ actions, children, ...shell }: ShellProps & { actions?: HeroAction[]; children: ReactNode }) {
  return <EngineShell {...shell} actions={actions}>{children}</EngineShell>;
}
