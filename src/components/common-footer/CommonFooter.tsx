import { useLocation } from "react-router-dom";
import { all_routes, authRouteKeys, legalRouteKeys, posRouteKeys, type RouteKey } from "@/routes/all_routes";
import { confirmBox } from "@/components/prime/ConfirmBox";
import { resetDemo } from "@/core/data/catalog";

/* The original's catalog/engine boot() appends "Reset demo data" to the footer on every catalog, shop and engine page.
   Pages without that boot: the two dashboards (index, dashboard-classic), blank, auth, legal and POS. */
const NO_RESET: RouteKey[] = ["index", "dashboardClassic", "blank", ...authRouteKeys, ...legalRouteKeys, ...posRouteKeys];
const RESET_PATHS = new Set<string>(
  (Object.keys(all_routes) as RouteKey[]).filter((k) => !NO_RESET.includes(k)).map((k) => all_routes[k]),
);

async function askReset() {
  if (await confirmBox({ title: "Reset demo data?", message: "All products, categories, brands, reviews and stock changes will return to the original demo catalogue.", confirm: "Reset", tone: "warning", icon: "ti-refresh" })) resetDemo();
}

export default function CommonFooter() {
  const { pathname } = useLocation();
  const showReset = RESET_PATHS.has(pathname.replace(/\/+$/, "") || "/");
  return (
    <footer className="flex flex-col items-center justify-between gap-2 border-t border-line pt-5 text-xs text-muted sm:flex-row">
      <p>© 2026 Dreams POS. All rights reserved.</p>
      <p>
        Designed &amp; developed by{" "}
        <a
          href="https://themeforest.net/user/dreamstechnologies"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-primary dark:text-primary-light"
        >
          Dreams Technologies
        </a>
      </p>
      {showReset && (
        <button type="button" className="font-semibold text-muted underline-offset-2 hover:text-ink hover:underline" onClick={() => void askReset()}>
          <i className="ti ti-refresh mr-1" />Reset demo data
        </button>
      )}
    </footer>
  );
}
