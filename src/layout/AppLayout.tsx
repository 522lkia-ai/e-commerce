import { Outlet } from "react-router-dom";
import CommonSidebar from "@/components/common-sidebar/CommonSidebar";
import CommonHeader from "@/components/common-header/CommonHeader";
import CommonFooter from "@/components/common-footer/CommonFooter";
import AiAssistant from "@/components/ai-assistant/AiAssistant";

/** Admin shell: icon rail + flyouts, topbar, page outlet, footer, floating Dreams AI assistant. */
export default function AppLayout() {
  return (
    <>
      <CommonSidebar />
      <div className="app-main">
        <CommonHeader />
        <main className="space-y-6 p-4 lg:p-6">
          <Outlet />
          <CommonFooter />
        </main>
      </div>
      <AiAssistant />
    </>
  );
}
