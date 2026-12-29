import {
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconDots,
  IconHome,
  IconHomeFilled,
  IconPlus,
  IconSettings,
  IconSettingsFilled,
  IconUsers,
  IconWallet,
} from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate, useParams } from "react-router";
import { BottomNav, type NavItem } from "@/components/base/BottomNav";
import { ManualBookingSheet } from "@/components/management/ManualBookingSheet";
import { cn } from "@/utils/cn";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";
import { homeForRole, loginPath } from "@/lib/routes";
import { businessManagementService } from "@/services";
import type { BusinessStatus } from "@/types/models";

const settingsItem: NavItem = {
  id: "settings",
  label: t("manage.nav.settings"),
  icon: IconSettings,
  activeIcon: IconSettingsFilled,
};

const navItems: NavItem[] = [
  { id: "home", label: t("manage.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "appointments", label: t("manage.nav.appointments"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
  { id: "customers", label: t("manage.nav.customers"), icon: IconUsers },
  { id: "finance", label: t("manage.nav.finance"), icon: IconWallet },
  { id: "more", label: t("manage.nav.more"), icon: IconDots },
];

const panelSections = new Set(["settings", "services", "schedule", "staff", "appointments", "customers", "finance", "packages", "more"]);

/**
 * Business management is a protected role boundary. The navigation and page
 * padding live here, outside the keyed route content, so every panel keeps the
 * same shell while only its outlet changes.
 */
export function BusinessManagementLayout() {
  const { session } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const isNewBusiness = location.pathname === "/business/new";
  const businessId = id || session.businessId || "";
  const [approval, setApproval] = useState<{ id: string; status: BusinessStatus | null; mode: string } | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [saveBarVisible, setSaveBarVisible] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve()
      .then(() => {
        if (!active) return null;
        setApproval(null);
        if (isNewBusiness || !businessId) return null;
        return businessManagementService.getBusiness(businessId);
      })
      .then((business) => {
        if (active && business) setApproval({ id: businessId, status: business.status ?? "approved", mode: business.mode ?? "booking" });
      })
      .catch(() => {
        if (active) setApproval({ id: businessId, status: null, mode: "booking" });
      });
    return () => { active = false; };
  }, [businessId, isNewBusiness]);

  // The manual-booking FAB lifts above a panel save bar whenever one is
  // mounted inside the outlet (settings/schedule mark theirs data-save-bar),
  // so it never covers the bar it would sit on (D141).
  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    const check = () => {
      const visible = Boolean(root.querySelector("[data-save-bar]"));
      setSaveBarVisible((current) => (current === visible ? current : visible));
    };
    const observer = new MutationObserver(check);
    observer.observe(root, { childList: true, subtree: true });
    void Promise.resolve().then(check);
    return () => observer.disconnect();
  }, []);

  if (!session.userId) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={loginPath(returnTo)} replace />;
  }
  if (session.role === "admin" && !session.adminAuthenticated) {
    return <Navigate to="/admin" replace />;
  }
  if (!isNewBusiness && session.role !== "business" && session.role !== "staff" && session.role !== "admin") {
    return <Navigate to={homeForRole(session.role)} replace />;
  }

  const panelPath = (section: string) => `/business/${encodeURIComponent(businessId)}/manage/${section}`;
  const section = location.pathname.match(/\/manage\/([^/]+)/)?.[1] ?? "home";
  // Focused pages (schedule, services, staff, packages, settings) work
  // without the bottom nav; the booking FAB docks on form pages but never
  // appears on packages/settings.
  const hideNav = section === "schedule" || section === "services" || section === "staff"
    || section === "packages" || section === "settings";
  const hideFab = section === "packages" || section === "settings";
  const approvalStatus = approval?.id === businessId ? approval.status : null;
  const approvalReady = approvalStatus !== null;
  const rejected = approvalStatus === "rejected";
  const locked = !approvalReady || approvalStatus === "pending" || approvalStatus === "suspended"
    || (rejected && session.role === "staff");
  const items = rejected
    ? [settingsItem]
    : session.role === "staff"
      ? [
          navItems[0]!,
          navItems[1]!,
          { id: "schedule", label: t("manage.quick.schedule"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
        ]
      : navItems;
  const showFab = !isNewBusiness && Boolean(businessId) && !hideFab
    && approvalStatus === "approved"
    && approval?.id === businessId && approval.mode === "booking";
  const active = items.some((item) => item.id === section)
    ? section
    : section === "settings" || section === "packages"
      ? items.some((item) => item.id === "more") ? "more" : "settings"
      : "home";
  const changeNav = (next: string) => {
    if (next === "home") {
      navigate("/business");
      return;
    }
    if (panelSections.has(next)) navigate(panelPath(next));
  };

  return (
    <>
      <div ref={contentRef} className={cn("px-4", showFab ? "pb-nav-fab" : hideNav && section !== "settings" ? "pb-safe" : "pb-nav")}>
        <Outlet />
      </div>
      {showFab ? (
        <>
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className={cn(
              "pressable button-3d fixed z-40 start-4 flex h-12 items-center gap-2 rounded-full bg-gradient-button-primary px-4 text-on-primary transition-motion",
              saveBarVisible ? "bottom-fab-raised" : hideNav ? "bottom-fab-docked" : "bottom-fab",
            )}
          >
            <IconPlus className="icon-md" aria-hidden="true" />
            {t("manage.manual.fab")}
          </button>
          <ManualBookingSheet businessId={businessId} open={manualOpen} onOpenChange={setManualOpen} />
        </>
      ) : null}
      {!isNewBusiness && !locked && !hideNav ? (
        <BottomNav
          label={t("manage.nav.label")}
          items={items}
          value={active}
          onChange={changeNav}
        />
      ) : null}
    </>
  );
}
