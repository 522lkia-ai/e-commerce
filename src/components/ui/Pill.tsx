export type PillTone = "success" | "danger" | "warn" | "info" | "muted";

const TONE_CHIP: Record<PillTone, string> = { success: "chip-up", danger: "chip-down", warn: "chip-gold", info: "chip-sky", muted: "chip-muted" };
const STATUS_TONE: Record<Exclude<PillTone, "muted">, string> = {
  success: "paid active delivered completed approved live published connected success resolved done sent online verified received refunded healthy enabled open-source yes confirmed settled complete",
  warn: "pending processing draft scheduled partial review in-progress in-transit packed paused waiting queued warning open reopened low expiring",
  info: "new shipped info out-for-delivery created invited dispatched on-order ordered trial",
  danger: "failed cancelled canceled rejected overdue blocked disabled expired error returned declined unpaid suspended critical offline inactive spam deleted",
};

function toneOf(value: string): PillTone {
  const k = String(value).toLowerCase().replace(/\s+/g, "-");
  return ((Object.keys(STATUS_TONE) as Exclude<PillTone, "muted">[]).find((t) => STATUS_TONE[t].split(" ").includes(k)) ?? "muted") as PillTone;
}

/** Coloured status pill. Known words (paid, pending, shipped, failed …) pick their own tone; pass `tone` to override. */
export default function Pill({ label, tone }: { label: string; tone?: PillTone }) {
  const text = String(label).replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
  return <span className={`chip ${TONE_CHIP[tone ?? toneOf(label)]}`}><span className="dot" />{text}</span>;
}
