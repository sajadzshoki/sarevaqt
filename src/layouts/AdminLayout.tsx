import {
  IconCalendarEvent,
  IconCategory,
  IconGift,
  IconPackage,
  IconLayoutDashboard,
  IconBuildingStore,
  IconMapPin,
  IconMoon,
  IconSettings,
  IconSun,
  IconUsers,
  IconWallet,
  IconLogout,
  type Icon,
} from "@tabler/icons-react";
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { Logo } from "@/components/base/Logo";
import { useSession } from "@/composables/session";
import { t, type MessageKey } from "@/i18n";
import type { Theme } from "@/lib/useTheme";
import { cn } from "@/utils/cn";

const items: { to: string; label: MessageKey; icon: Icon }[] = [
  { to: "/admin", label: "admin.nav.overview", icon: IconLayoutDashboard },
  { to: "/admin/businesses", label: "admin.nav.businesses", icon: IconBuildingStore },
  { to: "/admin/users", label: "admin.nav.users", icon: IconUsers },
  { to: "/admin/locations", label: "admin.nav.locations", icon: IconMapPin },
  { to: "/admin/categories", label: "admin.nav.categories", icon: IconCategory },
  { to: "/admin/bookings", label: "admin.nav.bookings", icon: IconCalendarEvent },
  { to: "/admin/finance", label: "admin.nav.finance", icon: IconWallet },
  { to: "/admin/campaigns", label: "admin.nav.campaigns", icon: IconGift },
  { to: "/admin/packages", label: "admin.nav.packages", icon: IconPackage },
  { to: "/admin/policy", label: "admin.nav.policy", icon: IconSettings },
];

interface AdminLayoutProps {
  theme: Theme;
  onToggleTheme: () => void;
}

/** Desktop-first admin shell. The login route deliberately has no sidebar. */
export function AdminLayout({ theme, onToggleTheme }: AdminLayoutProps) {
  const { session, logout } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const isLogin = location.pathname === "/admin/login";

  if (isLogin) {
    if (session.role === "admin" && session.adminAuthenticated) return <Navigate to="/admin" replace />;
    return (
      <main dir="rtl" className="flex min-h-dvh items-center justify-center bg-bg px-6 py-10 text-text">
        <div className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-card">
          <div className="mb-8 flex justify-center"><Logo /></div>
          <Outlet />
        </div>
      </main>
    );
  }

  if (session.role !== "admin" || !session.userId || !session.adminAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    const query = new URLSearchParams({ returnTo }).toString();
    return <Navigate to={`/admin/login?${query}`} replace />;
  }

  const signOut = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div dir="rtl" className="flex min-h-dvh bg-bg text-text">
      <aside className="hidden w-64 shrink-0 flex-col gap-6 border-l border-border bg-surface p-5 md:flex">
        <div className="flex items-center gap-3 px-2">
          <Logo />
          <div>
            <p className="font-bold text-text">{t("admin.title")}</p>
            <p className="text-small text-text-muted">{session.name}</p>
          </div>
        </div>
        <nav aria-label={t("admin.title")} className="flex flex-col gap-1">
          {items.map((item) => {
            const ItemIcon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/admin"}
                className={({ isActive }) => cn(
                  "flex items-center gap-3 rounded-md px-3 py-3 text-body text-text-muted transition-colors hover:bg-surface-2 hover:text-text",
                  isActive && "bg-surface-2 font-bold text-primary",
                )}
              >
                <ItemIcon className="icon-md" aria-hidden="true" />
                {t(item.label)}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-border bg-surface px-4 py-4 md:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-title text-text">{t("admin.title")}</h1>
              <p className="text-small text-text-muted">{t("admin.subtitle")}</p>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onToggleTheme} className="ui-field grid size-11 place-items-center" aria-label={t("admin.nav.theme")}>
                {theme === "dark" ? <IconSun className="icon-md" /> : <IconMoon className="icon-md" />}
              </button>
              <button type="button" onClick={() => void signOut()} className="ui-field flex min-h-11 items-center gap-2 px-3 text-small" aria-label={t("admin.nav.logout")}>
                <IconLogout className="icon-md" aria-hidden="true" />
                <span className="hidden lg:inline">{t("admin.nav.logout")}</span>
              </button>
            </div>
          </div>
          <nav aria-label={t("admin.title")} className="mt-4 flex gap-2 overflow-x-auto md:hidden">
            {items.map((item) => {
              const ItemIcon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/admin"}
                  className={({ isActive }) => cn(
                    "flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-small text-text-muted",
                    isActive && "bg-surface-2 font-bold text-primary",
                  )}
                >
                  <ItemIcon className="icon-sm" aria-hidden="true" />
                  {t(item.label)}
                </NavLink>
              );
            })}
          </nav>
        </header>
        <main className="mx-auto w-full max-w-[1500px] flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
