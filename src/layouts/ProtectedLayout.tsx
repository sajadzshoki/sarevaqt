import { Navigate, Outlet, useLocation } from "react-router";
import { useSession } from "@/composables/session";
import { loginPath } from "@/lib/routes";

/** Profile/settings routes require an authenticated mock or API session. */
export function ProtectedLayout() {
  const { session } = useSession();
  const location = useLocation();
  if (session.userId) return <Outlet />;
  const returnTo = `${location.pathname}${location.search}`;
  return <Navigate to={loginPath(returnTo)} replace />;
}
