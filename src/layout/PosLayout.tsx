import { Outlet } from "react-router-dom";
import CommonSidebar from "@/components/common-sidebar/CommonSidebar";
import CommonHeader from "@/components/common-header/CommonHeader";

/** POS terminal shell: same rail and topbar as the admin pages, but a plain `main` with no footer (as pos.html). */
export default function PosLayout() {
  return (
    <>
      <CommonSidebar />
      <div className="app-main">
        <CommonHeader />
        <main className="p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </>
  );
}
