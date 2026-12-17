import { notify } from "./feedback";

const KEY = "catalog:flash";
type Tone = "success" | "info" | "warn" | "error";

/** Queue a toast for the next page (used after a save that redirects). */
export function flash(message: string, tone: Tone = "success"): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ message, tone }));
  } catch {
    /* storage unavailable */
  }
}

/** Shows and clears a queued toast. Call after navigation. */
export function showFlash(): void {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return;
    sessionStorage.removeItem(KEY);
    const f = JSON.parse(raw) as { message: string; tone: Tone };
    setTimeout(() => notify[f.tone](f.message), 350);
  } catch {
    /* ignore */
  }
}
