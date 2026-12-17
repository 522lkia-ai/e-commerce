import { db } from "@/core/data/catalog";

/** Review store mutations, kept out of component bodies. */
export function applyStatus(ids: string[], status: string): void {
  ids.forEach((id) => {
    const r = db.reviews.find((x) => x.id === id);
    if (!r) return;
    r.status = status;
    if (status !== "flagged") r.flagReason = "";
    if (status === "flagged" && !r.flagReason) r.flagReason = "Flagged by a moderator";
  });
}

export function removeByIds(ids: string[]): void {
  db.reviews = db.reviews.filter((r) => !ids.includes(r.id));
}

export function applyReply(id: string, text: string): { name: string; edited: boolean } | null {
  const r = db.reviews.find((x) => x.id === id);
  if (!r) return null;
  const edited = !!r.reply;
  r.reply = { text, at: new Date().toISOString() };
  return { name: r.name, edited };
}

export const reviewsThisWeek = (): number => db.reviews.filter((r) => Date.now() - new Date(r.date).getTime() < 7 * 864e5).length;
