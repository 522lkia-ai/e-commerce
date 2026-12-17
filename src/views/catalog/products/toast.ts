import { notify } from "@/core/ui/feedback";

export type ToastTone = "success" | "info" | "warning" | "danger";

/** Maps the template's toast tones onto `notify`. */
export function toast(message: string, tone: ToastTone = "success"): void {
  if (tone === "danger") notify.error(message);
  else if (tone === "warning") notify.warn(message);
  else if (tone === "info") notify.info(message);
  else notify.success(message);
}
