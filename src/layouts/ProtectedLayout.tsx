import { Navigate, Outlet } from "react-router";
import { useSession } from "@/composables/session";

/** Profile/settings routes require an authenticated mock or API session. */
export function ProtectedLayout() {
  const { session } = useSession();
  return session.userId ? <Outlet /> : <Navigate to="/auth/login" replace />;
}
