import type { ReactNode } from "react";
import { Outlet } from "react-router";

/**
 * The app layout for every mobile-first route (customer, business, staff views):
 * one centred 430px column over the page background. Auth and admin layouts
 * arrive with their first screens (no dead layouts). `children` also lets route
 * loading/error fallbacks use the exact same shell.
 */
export function AppLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="relative mx-auto min-h-dvh w-full max-w-app overflow-x-clip bg-bg bg-gradient-page text-text">
      {children ?? <Outlet />}
    </div>
  );
}
