import { Outlet } from "react-router-dom";

/** Bare layout for sign-in, sign-up and legal pages (no rail or topbar). The auth phase adds the page chrome. */
export default function AuthLayout() {
  return <Outlet />;
}
