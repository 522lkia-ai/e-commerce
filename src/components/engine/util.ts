/* Engine utilities without JSX: initials, wave (demo sparkline) and toast with the engine's tone names. */
import { notify } from "@/core/ui/feedback";
import type { ToastTone } from "./types";

export const initials = (n: string): string => String(n).split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Smooth demo trend: wave(7, 5) -> 5 points. */
export const wave = (seed = 1, n = 7): number[] => Array.from({ length: n }, (_, i) => 10 + i * 2.2 + Math.sin((i + seed) * 1.7) * 3 + (seed % 5));

export function toast(msg: string, tone: ToastTone = "success"): void {
  if (tone === "danger") notify.error(msg);
  else if (tone === "warning") notify.warn(msg);
  else if (tone === "info") notify.info(msg);
  else notify.success(msg);
}
