import type { Rich } from "./types";

/** Number of words the stream reveal animates in a lead paragraph. */
export function countWords(r: Rich): number {
  return r.reduce<number>((n, seg) => n + (typeof seg === "string" ? seg : seg.b).split(/\s+/).filter(Boolean).length, 0);
}

/** "Typing" time before a reply lands, as the template: 0.7 s plus a little per character and some jitter. */
export function replyDelay(question: string): number {
  return 700 + Math.min(700, question.length * 10) + Math.random() * 300;
}
