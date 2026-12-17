/* Users & Access shared cells: role chip and relative time with the full date-time as tooltip. */
import { ago as agoFmt, fmtDateTime } from "@/utils/format";
import { TONE_CHIP, roles } from "./data";

export function RoleChip({ id }: { id: string }) {
  const r = roles().find((x) => x.id === id);
  return r ? <span className={`chip ${TONE_CHIP[r.tone] || "chip-muted"}`}>{r.name}</span> : <span className="chip chip-muted">Unknown</span>;
}
/** Relative time with the full date-time as tooltip. */
export const Recorded = ({ at }: { at: string }) => <span title={fmtDateTime(at)}>{agoFmt(at)}</span>;
