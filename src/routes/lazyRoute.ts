import { createElement, lazy, type ComponentType } from "react";
import RouteSuspense from "./RouteSuspense";

/** Wraps a dynamic import in Suspense. The import() literal must stay at the call site so Vite can split the chunk. */
export function lazyRoute(loader: () => Promise<{ default: ComponentType }>) {
  return createElement(RouteSuspense, { Page: lazy(loader) });
}
