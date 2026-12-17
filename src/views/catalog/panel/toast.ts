/** Notification helper shared by the catalog attribute/variant pages: maps the template's toast tones onto `notify`. */
import { notify } from "@/core/ui/feedback";
import { save } from "@/core/data/catalog";

export type ToastTone = "success" | "info" | "warning" | "danger";

export function toast(message: string, tone: ToastTone = "success"): void {
  if (tone === "danger") notify.error(message);
  else if (tone === "warning") notify.warn(message);
  else if (tone === "info") notify.info(message);
  else notify.success(message);
}

/** Persists the catalog db and warns when localStorage refuses the write. */
export function persist(): void {
  if (!save()) toast("Storage is full, so this change will be lost on reload.", "danger");
}
