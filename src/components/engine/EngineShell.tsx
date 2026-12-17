/**
 * EngineShell: the engine's shell() hero (breadcrumb, gold last word, description, hero actions, module .cnav pills)
 * on top of the shared ModuleHero, plus the page body. Wrapped in `#app.space-y-5` like the template (main itself is space-y-6).
 *
 *   <EngineShell group="store" current="storeProfile" title="Store Profile" desc="…" icon="ti-building-store"
 *     actions={[{ id: "export", label: "Export", icon: "ti-file-export", run: … }, { id: "add", label: "Add banner", icon: "ti-plus", primary: true, run: … }]}>
 *     …page body…
 *   </EngineShell>
 *
 * Action buttons get the original ids (`act-<id>`); `primary` gives the big gold button, others are `btn-soft`;
 * `href` renders a router link.
 */
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import ModuleHero from "@/components/module/ModuleHero";
import { moduleGroups } from "@/utils/moduleNav";
import type { HeroAction, ShellProps } from "./types";

const PRIMARY = "btn-primary btn-lg !rounded-xl font-bold shadow-lg shadow-primary/25";

export function HeroActions({ actions }: { actions: HeroAction[] }) {
  return (
    <>
      {actions.map((a, i) => {
        const cls = a.primary ? PRIMARY : "btn-soft";
        const body = <><i className={`ti ${a.icon}`} />{a.label}</>;
        return a.href
          ? <Link key={a.href} to={a.href} className={cls}>{body}</Link>
          : <button key={a.id || i} type="button" id={a.id ? `act-${a.id}` : undefined} className={cls} onClick={() => a.run?.()}>{body}</button>;
      })}
    </>
  );
}

export default function EngineShell({ group, current, title, desc, icon, actions = [], children }: ShellProps & { actions?: HeroAction[]; children?: ReactNode }) {
  return (
    <div id="app" className="space-y-5">
      <ModuleHero
        group={group} current={current} title={title} description={desc} icon={icon || moduleGroups[group].icon}
        actions={actions.length ? <HeroActions actions={actions} /> : undefined}
      />
      <div id="body" className="space-y-5">{children}</div>
    </div>
  );
}
