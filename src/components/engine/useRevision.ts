import { useReducer } from "react";

/** `[revision, bump]`: call bump() after mutating + persisting an mstore collection so the page re-renders. */
export function useRevision(): readonly [number, () => void] {
  const [rev, bump] = useReducer((n: number) => n + 1, 0);
  return [rev, bump] as const;
}
