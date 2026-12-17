"use no memo";
import Panel from "./Panel";
import type { DetailSpec } from "./types";

/** Quick-view drawer using the template's `.dlg-panel` markup (head with thumb/title/sub, scrolling body, foot). */
export default function Drawer({ visible, onHide, label, spec }: { visible: boolean; onHide: () => void; label: string; spec: DetailSpec | null }) {
  return (
    <Panel visible={visible} onHide={onHide} variant="drawer" label={label}>
      <div className="dlg-panel">
        <div className="dlg-head">
          {spec?.thumb}
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-extrabold text-ink">{spec?.title}</p>
            <p className="truncate text-xs text-muted">{spec?.sub}</p>
          </div>
          <button type="button" className="ibtn" aria-label="Close" onClick={onHide}><i className="ti ti-x" /></button>
        </div>
        <div className="dlg-body space-y-5">{spec?.body}</div>
        {spec?.foot && <div className="dlg-foot !justify-between">{spec.foot}</div>}
      </div>
    </Panel>
  );
}
