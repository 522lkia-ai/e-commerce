import { useSyncExternalStore } from "react";
import { db, getRevision, subscribe, type ShopDb } from "@/core/data/shop";

/**
 * Subscribes a component to the shop store and returns `[db, revision]`.
 * `db` is the real mutable store (edit it in place, then call save()/commit() from "@/core/data/shop");
 * every save() bumps `revision` and re-renders subscribed components.
 *
 * React Compiler: it memoizes by reference, and `db` collections are mutated in place, so a compiled
 * component that reads `db.orders` would keep stale results. Any component that reads the shop store
 * during render must therefore start with the `"use no memo"` directive (ListPage and every component
 * in src/components/shop already do), or pass `revision` into the derived value it computes.
 */
export function useShop(): readonly [ShopDb, number] {
  const revision = useSyncExternalStore(subscribe, getRevision, getRevision);
  return [db, revision] as const;
}
