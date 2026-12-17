import { useCallback, useState } from "react";

export type Id = string | number;

export interface Selection {
  ids: Set<Id>;
  size: number;
  has: (id: Id) => boolean;
  toggle: (id: Id, on?: boolean) => void;
  many: (ids: Id[], on: boolean) => void;
  clear: () => void;
  /** Drops ids that no longer exist. */
  prune: (valid: Id[]) => void;
}

/** Row selection for list pages (checkbox column + bulk bar). */
export function useSelection(): Selection {
  const [ids, setIds] = useState<Set<Id>>(new Set());
  const toggle = useCallback((id: Id, on?: boolean) => setIds((s) => {
    const n = new Set(s);
    const want = on ?? !n.has(id);
    if (want) n.add(id); else n.delete(id);
    return n;
  }), []);
  const many = useCallback((list: Id[], on: boolean) => setIds((s) => {
    const n = new Set(s);
    list.forEach((id) => (on ? n.add(id) : n.delete(id)));
    return n;
  }), []);
  const clear = useCallback(() => setIds(new Set()), []);
  const prune = useCallback((valid: Id[]) => setIds((s) => {
    const ok = new Set(valid);
    const n = new Set([...s].filter((id) => ok.has(id)));
    return n.size === s.size ? s : n;
  }), []);
  return { ids, size: ids.size, has: (id) => ids.has(id), toggle, many, clear, prune };
}
