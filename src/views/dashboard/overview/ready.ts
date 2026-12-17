import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { RefObject } from "react";

/** True once the page loader has gone: counters, bars and rings animate only after that, so they are seen. */
export const ReadyContext = createContext(false);

/** The loader is visible for 5 s counted from navigation start (performance.now()), so page load time is part of it. */
export const LOADER_MS = 5000;

/** True when the page was opened less than LOADER_MS ago, i.e. the loader still has something to show. */
export const loaderStillNeeded = (): boolean => typeof performance !== "undefined" && performance.now() < LOADER_MS;

export const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One-shot "scrolled into view" flag (IntersectionObserver, threshold 0.15), armed after the loader.
 * `replay` restarts the grow animation whenever its value changes (Top Products metric switch).
 */
export function useReveal<T extends Element>(replay?: unknown): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const ready = useContext(ReadyContext);
  const [shown, setShown] = useState(false);
  const prev = useRef(replay);

  useEffect(() => {
    const el = ref.current;
    if (!ready || !el || shown) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setShown(true); io.disconnect(); }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [ready, shown]);

  useEffect(() => {
    if (Object.is(prev.current, replay)) return;
    prev.current = replay;
    // back to 0; the observer above re-arms (it fires at once while the element is visible)
    const id = requestAnimationFrame(() => setShown(false));
    return () => cancelAnimationFrame(id);
  }, [replay]);

  return [ref, shown];
}
