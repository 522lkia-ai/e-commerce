import { Suspense, type ComponentType } from "react";
import { useLocation } from "react-router-dom";

function Fallback() {
  return (
    <div className="grid min-h-[40vh] place-items-center text-sm text-muted" role="status" aria-live="polite">
      <i className="ti ti-loader-2 animate-spin text-2xl" aria-label="Loading" />
    </div>
  );
}

/** Suspense keyed on the pathname so each page shows the loader while its chunk loads. */
export default function RouteSuspense({ Page }: { Page: ComponentType }) {
  const { pathname } = useLocation();
  return (
    <Suspense key={pathname} fallback={<Fallback />}>
      <Page />
    </Suspense>
  );
}
