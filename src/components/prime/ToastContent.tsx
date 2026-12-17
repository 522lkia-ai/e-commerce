import type { ToastMessage } from "primereact/toast";

/** Chip class + icon per severity, matching the template's toast (catalog ui.js TOAST map). */
const TONE: Record<NonNullable<ToastMessage["severity"]>, [cls: string, icon: string]> = {
  success: ["chip-up", "ti-circle-check"],
  info: ["chip-sky", "ti-info-circle"],
  warn: ["chip-gold", "ti-alert-triangle"],
  error: ["chip-down", "ti-alert-circle"],
  secondary: ["chip-muted", "ti-info-circle"],
  contrast: ["chip-muted", "ti-info-circle"],
};

/** The template's `.toast` body: a toned round icon and one line of text. */
export default function ToastContent({ severity = "success", summary, detail, icon: iconOverride }: { severity?: ToastMessage["severity"]; summary: string; detail?: string; icon?: string }) {
  const [cls, toneIcon] = TONE[severity];
  const icon = iconOverride ?? toneIcon;
  return (
    <>
      <span className={`chip ${cls} !size-8 shrink-0 !justify-center !p-0 text-base`}><i className={`ti ${icon}`} /></span>
      <p className="text-sm font-medium text-ink">
        {summary}
        {detail && <span className="block text-xs font-normal text-muted">{detail}</span>}
      </p>
    </>
  );
}
