import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "@/layout/AppLayout";
import AuthLayout from "@/layout/AuthLayout";
import PosLayout from "@/layout/PosLayout";
import RequireAuth from "./RequireAuth";
import NotFound from "@/views/common/NotFound";
import { authRoutes, posPage, publicRoutes } from "./router.link";

export default function AllRoutes() {
  return (
    <Routes>
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          {publicRoutes.map((r) => (
            <Route key={r.id} path={r.path} element={r.element} />
          ))}
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route element={<PosLayout />}>
          {posPage.map((r) => (
            <Route key={r.id} path={r.path} element={r.element} />
          ))}
        </Route>
      </Route>
      <Route element={<AuthLayout />}>
        {authRoutes.map((r) => (
          <Route key={r.id} path={r.path} element={r.element} />
        ))}
      </Route>
    </Routes>
  );
}
