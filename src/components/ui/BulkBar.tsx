export interface BulkAction {
  id: string;
  label: string;
  icon?: string;
  danger?: boolean;
  /** A dropdown instead of a button: `[value, label]` pairs. */
  options?: [string, string][];
}

interface BulkBarProps {
  count: number;
  actions: BulkAction[];
  onAction: (id: string, value?: string) => void;
  onClear: () => void;
}

/** Floating bar shown while rows are selected. */
export default function BulkBar({ count, actions, onAction, onClear }: BulkBarProps) {
  return (
    <div className={`bulkbar ${count > 0 ? "is-on" : ""}`} role="toolbar" aria-label="Bulk actions" inert={count === 0}>
      <p><b>{count}</b>selected</p>
      {actions.map((a) =>
        a.options ? (
          <select key={a.id} aria-label={a.label} value="" onChange={(e) => e.target.value && onAction(a.id, e.target.value)}>
            <option value="">{a.label}</option>
            {a.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ) : (
          <button key={a.id} type="button" className={a.danger ? "is-danger" : ""} onClick={() => onAction(a.id)}>
            <i className={`ti ${a.icon}`} />{a.label}
          </button>
        ),
      )}
      <button type="button" className="bulk-x" aria-label="Clear selection" onClick={onClear}><i className="ti ti-x" /></button>
    </div>
  );
}
