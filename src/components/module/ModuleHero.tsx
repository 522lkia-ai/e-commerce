import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { all_routes, type RouteKey } from "@/routes/all_routes";
import { moduleGroups, type ModuleGroupKey } from "@/utils/moduleNav";

interface ModuleHeroProps {
  group: ModuleGroupKey;
  /** Route of the page being shown; its pill is marked current. */
  current: RouteKey;
  title: string;
  description: string;
  icon: string;
  /** Right-hand hero actions (buttons/links). */
  actions?: ReactNode;
  /** Extra classes on the actions wrapper (e.g. "no-print"). */
  actionsClass?: string;
  /** Last breadcrumb label; defaults to the title. */
  crumb?: string;
  /** When set, the module crumb links to this route instead of being plain text. */
  groupTo?: RouteKey;
}

/** Page hero with breadcrumb, gold last word in the title, and the module's page pills (.cnav). */
export default function ModuleHero({ group, current, title, description, icon, actions, actionsClass, crumb, groupTo }: ModuleHeroProps) {
  const g = moduleGroups[group];
  const words = title.split(" ");
  const last = words.pop();
  return (
    <section className="oc welcome rise overflow-hidden p-5 sm:p-6" aria-labelledby="page-title">
      <span className="welcome-orb" aria-hidden="true" />
      <div className="relative flex flex-wrap items-center gap-4">
        <span className="hero-ico"><i className={`ti ${icon}`} /></span>
        <div className="min-w-0 flex-1">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to={all_routes.index}>Dashboard</Link>
            {/* the original shows the module crumb on every page, "Dashboard › Dashboard › Sales Dashboard" included */}
            <i className="ti ti-chevron-right" />
            {groupTo ? <Link to={all_routes[groupTo]}>{g.label}</Link> : <span>{g.label}</span>}
            <i className="ti ti-chevron-right" />
            <b>{crumb ?? title}</b>
          </nav>
          <h1 id="page-title" className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
            {words.length > 0 && `${words.join(" ")} `}<span className="gold-text">{last}</span>
          </h1>
          <p className="mt-1 max-w-xl text-xs text-muted">{description}</p>
        </div>
        <div className={actionsClass ? `flex flex-wrap items-center gap-2 ${actionsClass}` : "flex flex-wrap items-center gap-2"}>{actions}</div>
      </div>
      <div className="relative mt-4 rounded-2xl border border-line bg-surface/60 p-1 backdrop-blur">
        <nav className="cnav" aria-label={`${g.label} pages`}>
          {g.pages.map((p) => (
            <Link key={p.routeKey} to={all_routes[p.routeKey]} aria-current={p.routeKey === current ? "page" : undefined}>
              <i className={`ti ${p.icon}`} />{p.label}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
