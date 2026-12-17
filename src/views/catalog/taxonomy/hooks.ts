import { useEffect, useState } from "react";

/** Value that follows `value` after `ms` of quiet (the template debounces search by 160 ms). */
export function useDebounced<T>(value: T, ms = 160): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Remembered layout choice (localStorage, tolerant of blocked storage). */
export function useStoredView<T extends string>(key: string, allowed: readonly T[], fallback: T): [T, (v: T) => void] {
  const [view, setView] = useState<T>(() => {
    try {
      const v = localStorage.getItem(key) as T | null;
      return v && allowed.includes(v) ? v : fallback;
    } catch { return fallback; }
  });
  const set = (v: T) => {
    setView(v);
    try { localStorage.setItem(key, v); } catch { /* storage unavailable */ }
  };
  return [view, set];
}

/** Persist the db; warns when storage is full (same message as the template). */
export const STORAGE_FULL = "Storage is full, so this change will be lost on reload.";
