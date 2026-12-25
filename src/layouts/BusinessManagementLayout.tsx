import { Navigate, Outlet, useLocation } from "react-router";
import { useSession } from "@/composables/session";
import { homeForRole, loginPath } from "@/lib/routes";

/**
 * Business management is a protected role boundary. Keep the guard outside the
 * dashboard resource so an unsigned guest never triggers a forbidden data read.
 */
export function BusinessManagementLayout() {
  const { session } = useSession();
  const location = useLocation();

  if (!session.userId) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={loginPath(returnTo)} replace />;
  }
  if (session.role === "admin" && !session.adminAuthenticated) {
    return <Navigate to="/admin" replace />;
  }
  if (session.role !== "business" && session.role !== "staff" && session.role !== "admin") {
    return <Navigate to={homeForRole(session.role)} replace />;
  }
  return <Outlet />;
}
