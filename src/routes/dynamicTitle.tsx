import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { showFlash } from "@/core/ui/flash";
import { all_routes, pageTitles, type RouteKey } from "./all_routes";

const byPath = new Map<string, string>(
  (Object.keys(all_routes) as RouteKey[]).map((k) => [all_routes[k], pageTitles[k]]),
);

/** Sets document.title from the source page titles. */
export default function DynamicTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = byPath.get(pathname) ?? "Dreams POS";
    showFlash();
  }, [pathname]);
  return null;
}
