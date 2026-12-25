import { Outlet, useLocation } from "react-router";
import { CustomerBottomNav } from "@/components/customer/CustomerBottomNav";
import { RouteContent } from "@/components/base/RouteContent";

const customerTabPaths = new Set(["/", "/search", "/appointments", "/profile", "/profile/favorites"]);

interface CustomerLayoutProps {
  entering: boolean;
  fallbackFade: boolean;
}

/** One customer shell: only the Outlet is keyed, so the nav survives tab changes. */
export function CustomerLayout({ entering, fallbackFade }: CustomerLayoutProps) {
  const location = useLocation();
  const pathname = location.pathname.length > 1 ? location.pathname.replace(/\/+$/, "") : location.pathname;
  return (
    <>
      <RouteContent entering={entering} fallbackFade={fallbackFade}>
        <Outlet />
      </RouteContent>
      {customerTabPaths.has(pathname) && <CustomerBottomNav />}
    </>
  );
}
