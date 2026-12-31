import "@/styles/admin.css";
import {
  IconBell,
  IconBuildingStore,
  IconCalendarEvent,
  IconCategory,
  IconChevronDown,
  IconExternalLink,
  IconFileText,
  IconGift,
  IconHistory,
  IconHeadset,
  IconInfoCircle,
  IconLayoutDashboard,
  IconLayoutSidebarRight,
  IconLogout,
  IconMapPin,
  IconMenu2,
  IconMessageStar,
  IconMoon,
  IconPackage,
  IconPhoto,
  IconRefresh,
  IconSearch,
  IconSettings,
  IconShieldCheck,
  IconSun,
  IconUserPlus,
  IconUsers,
  IconWallet,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { useEffect, useMemo, useState } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router";
import { Logo } from "@/components/base/Logo";
import {
  AdminAvatar,
  AdminButton,
  AdminDrawer,
  AdminIconButton,
  AdminToastProvider,
} from "@/components/admin/AdminPrimitives";
import { useSession } from "@/composables/session";
import { useAdminData } from "@/composables/useAdminData";
import { t } from "@/i18n";
import { formatNumber } from "@/lib/format";
import { notificationChangeEvent } from "@/lib/notifications";
import type { Theme } from "@/lib/useTheme";
import { adminService } from "@/services";
import type { BusinessDetail, Booking, AdminUser } from "@/types/models";
import { cn } from "@/utils/cn";
import { listMockAccounts } from "@/mocks/authAccounts";
import { presetForPermissions } from "@/services/admin/shared";
import { presetLabel } from "@/screens/admin/AdminAdmins";

interface AdminNavItem { to: string; label: string; icon: Icon; badge?: "businesses" | "notifications" | "feedback" }
interface AdminNavGroup { label: string; items: AdminNavItem[] }

const groups: AdminNavGroup[] = [
  { label: "مدیریت اصلی", items: [
    { to: "/admin", label: "داشبورد", icon: IconLayoutDashboard },
    { to: "/admin/bookings", label: "نوبت‌ها", icon: IconCalendarEvent },
    { to: "/admin/businesses", label: "کسب‌وکارها", icon: IconBuildingStore, badge: "businesses" },
    { to: "/admin/users", label: "کاربران", icon: IconUsers },
  ] },
  { label: "مالی و بازاریابی", items: [
    { to: "/admin/finance", label: "امور مالی", icon: IconWallet },
    { to: "/admin/packages", label: "پکیج‌ها", icon: IconPackage },
    { to: "/admin/campaigns", label: "کمپین‌ها", icon: IconGift },
    { to: "/admin/referrals", label: "معرفی‌ها", icon: IconUserPlus },
  ] },
  { label: "محتوا", items: [
    { to: "/admin/content/about", label: "دربارهٔ سر وقت", icon: IconInfoCircle },
    { to: "/admin/content/terms", label: "قوانین و مقررات", icon: IconFileText },
    { to: "/admin/content/privacy", label: "حریم خصوصی", icon: IconShieldCheck },
    { to: "/admin/support", label: "پشتیبانی و سوالات متداول", icon: IconHeadset },
  ] },
  { label: "انتشار", items: [
    { to: "/admin/app-versions", label: "نسخه‌های اپ", icon: IconRefresh },
    { to: "/admin/feedback", label: "پیشنهادات و انتقادها", icon: IconMessageStar, badge: "feedback" },
    { to: "/admin/feedback-categories", label: "دسته‌بندی بازخورد", icon: IconSettings },
  ] },
  { label: "مدیریت محتوا", items: [
    { to: "/admin/locations", label: "مدیریت مناطق", icon: IconMapPin },
    { to: "/admin/categories", label: "دسته‌بندی‌ها", icon: IconCategory },
    { to: "/admin/reviews", label: "نظرات", icon: IconMessageStar },
    { to: "/admin/notifications", label: "اعلانی‌ها", icon: IconBell, badge: "notifications" },
    { to: "/admin/home-banner", label: "بنر صفحه اصلی", icon: IconPhoto },
  ] },
  { label: "سیستم", items: [
    { to: "/admin/settings", label: "تنظیمات", icon: IconSettings },
    { to: "/admin/admins", label: "مدیران و دسترسی‌ها", icon: IconShieldCheck },
    { to: "/admin/activity", label: "گزارش فعالیت‌ها", icon: IconHistory },
  ] },
];

const navLabels: Record<string, string> = Object.fromEntries(groups.flatMap((group) => group.items.map((item) => [item.to, item.label])));

/** Nav path → permission section; the sidebar hides sections the admin cannot even view. */
const navSections: Record<string, string> = {
  "/admin": "overview",
  "/admin/bookings": "bookings",
  "/admin/businesses": "businesses",
  "/admin/users": "users",
  "/admin/finance": "finance",
  "/admin/referrals": "referrals",
  "/admin/packages": "packages",
  "/admin/campaigns": "campaigns",
  "/admin/content": "content",
  "/admin/support": "content",
  "/admin/app-versions": "app-versions",
  "/admin/feedback": "feedback",
  "/admin/feedback-categories": "feedback",
  "/admin/locations": "locations",
  "/admin/categories": "categories",
  "/admin/reviews": "reviews",
  "/admin/notifications": "notifications",
  "/admin/home-banner": "home-banner",
  "/admin/settings": "settings",
  "/admin/admins": "admins",
  "/admin/activity": "activity",
};

function AdminNavigation({ collapsed, onNavigate, pending, unread, feedbackNew, isVisible }: { collapsed: boolean; onNavigate?: () => void; pending: number; unread: number; feedbackNew: number; isVisible: (path: string) => boolean }) {
  return <nav aria-label="منوی پنل ادمین" className="admin-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 py-4">
    {groups.map((group) => {
      const visibleItems = group.items.filter((item) => isVisible(item.to));
      if (!visibleItems.length) return null;
      return <section key={group.label}>
      {!collapsed ? <p className="px-3 pb-2 pt-1 text-[0.625rem] font-medium text-[var(--admin-muted)]">{group.label}</p> : <hr className="mb-2 border-[var(--admin-line)]" />}
      <div className="flex flex-col gap-1">{visibleItems.map((item) => {
        const Glyph = item.icon;
        const count = item.badge === "businesses" ? pending : item.badge === "notifications" ? unread : item.badge === "feedback" ? feedbackNew : 0;
        return <NavLink key={item.to} to={item.to} end={item.to === "/admin"} title={collapsed ? item.label : undefined} onClick={onNavigate} className={({ isActive }) => cn("pressable flex min-h-10 items-center gap-3 rounded-lg px-3 text-xs font-medium transition-colors", collapsed && "justify-center px-0", isActive ? "bg-[var(--admin-primary)] font-bold text-white" : "text-[var(--admin-muted)] hover:bg-[var(--admin-soft)] hover:text-[var(--admin-primary)]")}>
          <Glyph className="icon-md shrink-0" />{!collapsed ? <span className="truncate">{item.label}</span> : null}{!collapsed && count > 0 ? <span className={cn("ms-auto grid min-w-5 place-items-center rounded-full px-1.5 py-0.5 text-[0.625rem] font-bold", "bg-[var(--admin-soft)] text-[var(--admin-primary)]")}>{formatNumber(count)}</span> : null}
        </NavLink>;
      })}</div>
      </section>;
    })}
  </nav>;
}

function GlobalSearch({ open, onOpenChange, onNavigate }: { open: boolean; onOpenChange: (open: boolean) => void; onNavigate: (path: string) => void }) {
  const [query, setQuery] = useState("");
  const businesses = useAdminData("shell-businesses", () => adminService.getBusinesses());
  const users = useAdminData("shell-users", () => adminService.getUsers());
  const bookings = useAdminData("shell-bookings", () => adminService.getBookings());
  const results = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("fa");
    if (!needle) return [];
    const businessResults = (businesses.data ?? []).filter((business: BusinessDetail) => `${business.name} ${business.address}`.toLocaleLowerCase("fa").includes(needle)).slice(0, 5).map((business) => ({ id: business.id, title: business.name, subtitle: business.address, path: `/admin/businesses?detail=${business.id}` }));
    const userResults = (users.data ?? []).filter((user: AdminUser) => `${user.name} ${user.phone}`.includes(needle)).slice(0, 4).map((user) => ({ id: user.id, title: user.name, subtitle: user.phone, path: `/admin/users?detail=${user.id}` }));
    const bookingResults = (bookings.data ?? []).filter((booking: Booking) => `${booking.businessName} ${booking.customerName ?? booking.customerId} ${booking.id}`.toLocaleLowerCase("fa").includes(needle)).slice(0, 5).map((booking) => ({ id: booking.id, title: booking.businessName, subtitle: `${booking.customerName ?? booking.customerId} · ${booking.id}`, path: `/admin/bookings?detail=${booking.id}` }));
    return [...businessResults, ...userResults, ...bookingResults].slice(0, 12);
  }, [query, businesses.data, users.data, bookings.data]);
  return <AdminDrawer open={open} onOpenChange={onOpenChange} title="جستجوی سراسری" description="کسب‌وکار، کاربر یا نوبت را پیدا کنید" wide>
    <label className="flex min-h-11 items-center gap-2 rounded-lg border border-[var(--admin-primary)] bg-[var(--admin-canvas)] px-3"><IconSearch className="icon-md text-[var(--admin-primary)]" /><input autoFocus aria-label="جستجوی سراسری" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="نام، شماره موبایل یا کد نوبت…" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />{query ? <AdminIconButton label="پاک کردن" onClick={() => setQuery("")}><IconX className="icon-sm" /></AdminIconButton> : <kbd dir="ltr" className="rounded border border-[var(--admin-line)] px-2 py-1 text-xs">/</kbd>}</label>
    <div className="mt-4">{!query ? <p className="py-10 text-center text-xs text-[var(--admin-muted)]">برای شروع جستجو کنید؛ میان‌بر کیبورد: /</p> : results.length === 0 ? <p className="py-10 text-center text-xs text-[var(--admin-muted)]">نتیجه‌ای پیدا نشد.</p> : <ul className="divide-y divide-[var(--admin-line)]">{results.map((result) => <li key={result.id}><button type="button" className="flex w-full items-center gap-3 py-3 text-start hover:text-[var(--admin-primary)]" onClick={() => { onOpenChange(false); onNavigate(result.path); }}><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{result.title}</span><span className="mt-1 block truncate text-xs text-[var(--admin-muted)]">{result.subtitle}</span></span><span className="text-[0.625rem] text-[var(--admin-muted)]">{navLabels[result.path.split("?")[0]!] ?? "پنل"}</span></button></li>)}</ul>}</div>
  </AdminDrawer>;
}

export function AdminLayout({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  const { session, logout } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const isLogin = location.pathname === "/admin/login";
  const [collapsed, setCollapsed] = useState(() => sessionStorage.getItem("sarvaght:admin-rail") === "compact");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const businesses = useAdminData("layout-businesses", () => adminService.getBusinesses());
  const pending = (businesses.data ?? []).filter((business) => business.status === "pending").length;
  const [notificationTick, setNotificationTick] = useState(0);
  const notifications = useAdminData(`layout-notifications-${session.userId ?? "guest"}-${notificationTick}-${location.pathname}`, () =>
    session.role === "admin" && session.adminAuthenticated ? adminService.getNotifications() : Promise.resolve([]));
  const unread = (notifications.data ?? []).filter((item) => item.recipientUserId === session.userId && !item.read).length;
  const feedback = useAdminData(`layout-feedback-${session.userId ?? "guest"}`, () =>
    session.role === "admin" && session.adminAuthenticated ? adminService.getFeedback() : Promise.resolve([]));
  const feedbackNew = (feedback.data ?? []).filter((item) => item.status === "new").length;

  useEffect(() => {
    const refresh = () => setNotificationTick((value) => value + 1);
    window.addEventListener(notificationChangeEvent(), refresh);
    return () => window.removeEventListener(notificationChangeEvent(), refresh);
  }, []);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input,textarea,select,[contenteditable=true]")) return;
      if (event.key === "/" || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") { setProfileOpen(false); setMobileOpen(false); }
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, []);

  if (isLogin) {
    if (session.role === "admin" && session.adminAuthenticated) return <Navigate to="/admin" replace />;
    return <main dir="rtl" className="flex min-h-dvh items-center justify-center bg-bg px-6 py-10 text-text"><div className="w-full max-w-md rounded-xl border border-border bg-surface p-8 shadow-card"><div className="mb-8 flex justify-center"><Logo /></div><Outlet /></div></main>;
  }
  if (session.role !== "admin" || !session.userId || !session.adminAuthenticated) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`/admin/login?${new URLSearchParams({ returnTo }).toString()}`} replace />;
  }

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    sessionStorage.setItem("sarvaght:admin-rail", next ? "compact" : "wide");
  };
  const signOut = async () => { await logout(); navigate("/admin/login", { replace: true }); };
  const currentAdminAccount = listMockAccounts().find((item) => item.id === session.userId);
  const sectionVisible = (path: string) => {
    const section = navSections[path] ?? Object.entries(navSections)
      .filter(([prefix]) => path.startsWith(`${prefix}/`))
      .sort((a, b) => b[0].length - a[0].length)[0]?.[1];
    if (!section || !currentAdminAccount?.adminPermissions) return true;
    return (currentAdminAccount.adminPermissions[section] ?? "edit") !== "none";
  };
  const roleLabel = presetLabel(
    currentAdminAccount?.adminPermissions
      ? presetForPermissions(currentAdminAccount.adminPermissions)
      : "super_admin",
  );
  const go = (path: string) => { setProfileOpen(false); setMobileOpen(false); navigate(path); };

  return <AdminToastProvider><div dir="rtl" className="admin-shell flex min-h-dvh">
    <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-l border-[var(--admin-line)] bg-[var(--admin-paper)] md:flex", collapsed ? "w-20" : "w-60 xl:w-64")}>
      <div className={cn("flex min-h-18 items-center border-b border-[var(--admin-line)] px-4", collapsed ? "justify-center" : "justify-between")}>
        {!collapsed ? <NavLink to="/admin" aria-label="داشبورد ادمین"><Logo /></NavLink> : <span className="text-lg font-extrabold text-[var(--admin-primary)]">س</span>}
        <AdminIconButton label={collapsed ? "باز کردن منو" : "جمع کردن منو"} onClick={toggleCollapsed}><IconLayoutSidebarRight className="icon-md" /></AdminIconButton>
      </div>
      <AdminNavigation collapsed={collapsed} pending={pending} unread={unread} feedbackNew={feedbackNew} isVisible={sectionVisible} />
      <button type="button" onClick={() => go("/")} className="flex min-h-14 shrink-0 items-center gap-3 border-t border-[var(--admin-line)] px-6 text-xs font-bold text-[var(--admin-muted)] hover:text-[var(--admin-primary)]"><IconExternalLink className="icon-md" />{!collapsed ? "مشاهده اپلیکیشن" : null}</button>
    </aside>
    <div className="flex min-w-0 flex-1 flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--admin-line)] bg-[var(--admin-paper)]">
        <div className="flex h-18 items-center gap-2 px-4 md:px-6 xl:px-8">
          <AdminIconButton label="باز کردن منو" className="md:hidden" onClick={() => setMobileOpen(true)}><IconMenu2 className="icon-md" /></AdminIconButton>
          <button type="button" onClick={() => setSearchOpen(true)} className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--admin-line)] bg-[var(--admin-canvas)] px-3 text-start text-xs text-[var(--admin-muted)] hover:border-[var(--admin-primary)] md:max-w-96"><IconSearch className="icon-md" /><span className="hidden sm:inline">جستجو در پنل مدیریت…</span><kbd dir="ltr" className="ms-auto hidden rounded border border-[var(--admin-line)] bg-[var(--admin-paper)] px-2 py-0.5 text-[0.625rem] sm:block">/</kbd></button>
          <div className="ms-auto flex items-center gap-1">
            <AdminIconButton label={theme === "dark" ? "حالت روشن" : "حالت تیره"} onClick={onToggleTheme}>{theme === "dark" ? <IconSun className="icon-md" /> : <IconMoon className="icon-md" />}</AdminIconButton>
            <div className="relative"><AdminIconButton label="اعلانی‌ها" onClick={() => go("/admin/notifications")}><IconBell className="icon-md" /></AdminIconButton>{unread > 0 ? <span className="pointer-events-none absolute end-2 top-2 size-2 rounded-full bg-[var(--admin-red)] ring-2 ring-[var(--admin-paper)]" /> : null}</div>
            <div className="relative ms-1 border-s border-[var(--admin-line)] ps-3">
              <button type="button" aria-label="منوی حساب مدیر" aria-expanded={profileOpen} onClick={() => setProfileOpen(!profileOpen)} className="flex items-center gap-2 rounded-lg p-1 text-start hover:bg-[var(--admin-soft)]"><AdminAvatar name={session.name ?? "مدیر"} id={session.userId} /><span className="hidden sm:block"><span className="block text-xs font-bold">{session.name}</span><span className="block text-[0.625rem] text-[var(--admin-muted)]">{roleLabel}</span></span><IconChevronDown className="icon-sm text-[var(--admin-muted)]" /></button>
              {profileOpen ? <div className="absolute end-0 top-full z-50 mt-2 w-56 rounded-xl border border-[var(--admin-line)] bg-[var(--admin-paper)] p-2 shadow-[var(--elevation-float)]"><div className="border-b border-[var(--admin-line)] p-2"><p className="text-xs font-bold">{session.name}</p><p className="mt-1 text-[0.625rem] text-[var(--admin-muted)]" dir="ltr">{session.phone}</p></div><button type="button" className="mt-1 flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-start text-xs hover:bg-[var(--admin-soft)]" onClick={() => go("/admin/admins")}><IconShieldCheck className="icon-sm" />حساب و دسترسی‌ها</button><button type="button" className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-start text-xs hover:bg-[var(--admin-soft)]" onClick={() => go("/")}><IconExternalLink className="icon-sm" />مشاهده اپلیکیشن</button><button type="button" className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2 text-start text-xs text-[var(--admin-red)] hover:bg-[var(--color-danger-bg)]" onClick={() => void signOut()}><IconLogout className="icon-sm" />{t("admin.nav.logout")}</button></div> : null}
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 md:p-6 xl:px-8"><Outlet /></main>
    </div>
    <AdminDrawer open={mobileOpen} onOpenChange={setMobileOpen} title="منوی پنل ادمین"><AdminNavigation collapsed={false} pending={pending} unread={unread} feedbackNew={feedbackNew} isVisible={sectionVisible} onNavigate={() => setMobileOpen(false)} /><AdminButton tone="soft" className="mt-4 w-full" onClick={() => go("/")}><IconExternalLink className="icon-sm" />مشاهده اپلیکیشن</AdminButton></AdminDrawer>
    <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} onNavigate={go} />
  </div></AdminToastProvider>;
}
