import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "@/redux/hooks";
import { all_routes } from "./all_routes";

/** Route guard. The shell runs on a demo session until the authentication phase lands real flows. */
export default function RequireAuth() {
  const token = useAppSelector((s) => s.auth.token);
  const location = useLocation();
  if (!token) return <Navigate to={all_routes.login} replace state={{ from: location }} />;
  return <Outlet />;
}
