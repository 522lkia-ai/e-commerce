"use no memo";
import { Link } from "react-router-dom";
import type { RowAction } from "./types";

/** Icon / labelled buttons for one row (the `actionsHtml` of the original engine). */
export default function RowActions<R>({ actions, row, id, onRun }: { actions: RowAction<R>[]; row: R; id: string; onRun: (a: RowAction<R>) => void }) {
  return (
    <div className="flex items-center justify-end gap-0.5">
      {actions.map((a) => {
        const label = `${a.label} ${id}`;
        if (a.primary) {
          return <button key={a.id} type="button" className="btn-soft !px-2.5 !py-1.5 text-[11px]" data-act={a.id} title={a.label} onClick={() => onRun(a)}><i className={`ti ${a.icon}`} />{a.label}</button>;
        }
        if (a.href) {
          return <Link key={a.id} to={a.href(row)} className="ibtn" aria-label={label} title={a.label}><i className={`ti ${a.icon}`} /></Link>;
        }
        return <button key={a.id} type="button" className={`ibtn ${a.danger ? "is-danger" : ""}`} data-act={a.id} aria-label={label} title={a.label} onClick={() => onRun(a)}><i className={`ti ${a.icon}`} /></button>;
      })}
    </div>
  );
}
