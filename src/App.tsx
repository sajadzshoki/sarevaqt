import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import {
  BrowserRouter,
  HashRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router";
import { AppErrorBoundary } from "@/components/base/AppErrorBoundary";
import { ErrorState } from "@/components/base/ErrorState";
import { IconGradients } from "@/components/base/IconGradients";
import { Skeleton } from "@/components/base/Skeleton";
import { ToastProvider } from "@/components/base/Toast";
import { t } from "@/i18n";
import { FavoritesProvider } from "@/composables/favorites";
import { SessionProvider } from "@/composables/session";
import { AppLayout } from "@/layouts/AppLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { CustomerLayout } from "@/layouts/CustomerLayout";
import { BusinessManagementLayout } from "@/layouts/BusinessManagementLayout";
import { AdminLayout } from "@/layouts/AdminLayout";
import { ProtectedLayout } from "@/layouts/ProtectedLayout";
import { RouteContent } from "@/components/base/RouteContent";
import { runTransition, supportsViewTransitions } from "@/lib/motion";
import { useTheme } from "@/lib/useTheme";
import { BusinessScreen } from "@/screens/BusinessScreen";
import { BusinessManagementScreen } from "@/screens/BusinessManagementScreen";
import { BusinessNewScreen } from "@/screens/BusinessNewScreen";
import { AdminLoginScreen } from "@/screens/admin/AdminLoginScreen";
import { AdminScreen } from "@/screens/admin/AdminScreen";
import { AppointmentsScreen } from "@/screens/AppointmentsScreen";
import { HomeScreen } from "@/screens/HomeScreen";
import { ManageScreen } from "@/screens/ManageScreen";
import { SearchScreen } from "@/screens/SearchScreen";
import { LoginScreen } from "@/screens/auth/LoginScreen";
import { OtpScreen } from "@/screens/auth/OtpScreen";
import { RoleScreen } from "@/screens/auth/RoleScreen";
import { FavoritesScreen } from "@/screens/profile/FavoritesScreen";
import { LocationScreen } from "@/screens/profile/LocationScreen";
import { ProfileScreen } from "@/screens/profile/ProfileScreen";
import { SupportScreen } from "@/screens/profile/SupportScreen";
import { ContentScreen } from "@/screens/profile/ContentScreen";
import { WhatsNewScreen } from "@/screens/profile/WhatsNewScreen";
import { FeedbackScreen } from "@/screens/profile/FeedbackScreen";
import { ReleaseUpdateGate } from "@/components/release/ReleaseUpdateGate";
import { NotificationsScreen } from "@/screens/profile/NotificationsScreen";
import { CitySelectionGate } from "@/components/profile/CitySelectionGate";
import { ReviewsScreen } from "@/screens/profile/ReviewsScreen";
import { OffersScreen } from "@/screens/profile/OffersScreen";
import { InviteScreen } from "@/screens/profile/InviteScreen";
import { savePendingReferralCode } from "@/lib/referral";
import { SettingsScreen } from "@/screens/profile/SettingsScreen";
import { StaffInvitationScreen } from "@/screens/StaffInvitationScreen";
import type { Screen } from "@/screens/types";

/** Position in this list decides whether a change reads as forward or back. */
const pathOrder = (path: string) => (path === "/" ? 0 : path === "/search" ? 1 : path === "/business" ? 2 : 1);
const isBusinessDetailPath = (path: string) => /^\/business\/[^/]+$/.test(path) && path !== "/business/new";
const screenPath: Record<Screen, string> = {
  home: "/",
  search: "/search",
  business: import.meta.env.MODE === "api" || import.meta.env.MODE === "myket" || import.meta.env.MODE === "bazaar"
    ? "/business/"
    : "/business/aria-beauty",
  manage: "/business",
};

// The dev-only control is lazy and is eliminated from every API-family production build.
const DevPanel =
  import.meta.env.MODE === "api" || import.meta.env.MODE === "myket" || import.meta.env.MODE === "bazaar"
    ? null
    : lazy(() =>
        import("@/components/dev/DevPanel").then((module) => ({
          default: module.DevPanel,
        })),
      );

// The UI catalogue is a development tool, not a product screen or an API-family build route.
const UiGallery =
  import.meta.env.MODE === "api" || import.meta.env.MODE === "myket" || import.meta.env.MODE === "bazaar"
    ? null
    : lazy(() =>
        import("@/components/dev/UiGallery").then((module) => ({
          default: module.UiGallery,
        })),
      );

const routeLoading = (
  <AppLayout>
    <main
      aria-busy="true"
      aria-label={t("common.loading")}
      className="flex flex-col gap-5 px-4 pb-nav pt-safe"
    >
      <Skeleton className="h-40 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />
      <Skeleton className="h-24 w-full rounded-lg" />
    </main>
  </AppLayout>
);

const routeError = (
  <AppLayout>
    <main className="flex min-h-dvh items-center px-4 pb-nav pt-safe">
      <ErrorState
        message={t("common.error")}
        retryLabel={t("common.retry")}
        onRetry={() => window.location.reload()}
      />
    </main>
  </AppLayout>
);

function isAndroidWebView(): boolean {
  if (typeof navigator === "undefined") return false;
  return /Android/i.test(navigator.userAgent) && /; wv\)/i.test(navigator.userAgent);
}

export default function App() {
  // Android WebViews often cannot serve index.html for BrowserRouter subpaths.
  // Keep the normal router everywhere else and use hash URLs only in that WebView.
  const Router = isAndroidWebView() ? HashRouter : BrowserRouter;
  return (
    <Router>
      <IconGradients />
      <AppErrorBoundary fallback={routeError}>
        <Suspense fallback={routeLoading}>
          <ToastProvider>
            <SessionProvider>
              <FavoritesProvider>
                <AppShell />
              </FavoritesProvider>
            </SessionProvider>
          </ToastProvider>
        </Suspense>
      </AppErrorBoundary>
    </Router>
  );
}

function AppShell() {
  const location = useLocation();
  const routerNavigate = useNavigate();
  // Routes that have been left once: their entrance (stagger, count-up, chart) does not replay.
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set());
  const [theme, toggleTheme] = useTheme();
  const homeScroll = useRef(0);
  // Set when a navigation scrolls inside its transition, so the popstate effect stands down.
  const scrolledByUs = useRef(false);
  const lastPath = useRef(location.pathname);

  const navigate = (to: string, restoreHomeScroll = false, preserveScroll = false, state?: { from?: string }) => {
    if (to === location.pathname) return;
    if (location.pathname === "/") homeScroll.current = window.scrollY;
    const kind = pathOrder(to) > pathOrder(location.pathname) ? "forward" : "back";
    runTransition(
      kind,
      () => {
        setSeen((current) => new Set(current).add(location.pathname));
        routerNavigate(to, { state });
      },
      // Back returns to where the card was, so the cover photo can land on it.
      () => {
        scrolledByUs.current = true;
        // Search owns its cached reading position; do not overwrite it with zero.
        if (!preserveScroll) window.scrollTo(0, restoreHomeScroll ? homeScroll.current : 0);
      },
    );
  };

  // REF-1: a ?ref= on any route (invite link, PWA load, installed-app deep
  // link) becomes the pending referral code the login flow will apply once.
  useEffect(() => {
    const ref = new URLSearchParams(location.search).get("ref");
    if (ref) savePendingReferralCode(ref);
  }, [location.search]);

  // Browser back/forward (popstate) never passes through runTransition: restore the
  // Home scroll when coming back from the detail page, otherwise start at the top.
  useEffect(() => {
    const previous = lastPath.current;
    lastPath.current = location.pathname;
    if (previous === location.pathname) return;
    if (scrolledByUs.current) {
      scrolledByUs.current = false;
      return;
    }
    // Search restores its own cached position; a global zero scroll would jump.
    if (location.pathname === "/search" && isBusinessDetailPath(previous)) return;
    window.scrollTo(0, location.pathname === "/" && isBusinessDetailPath(previous) ? homeScroll.current : 0);
  }, [location]);

  // Only the seeded cards with `hasDetail` call this; other cards stay inert.
  const openBusiness = (businessId: string) => {
    const from = location.pathname === "/search" ? `${location.pathname}${location.search}` : undefined;
    navigate(`/business/${businessId}`, false, false, from ? { from } : undefined);
  };

  const isUiGallery = location.pathname === "/dev/ui";
  const entering = !seen.has(location.pathname);
  // Browsers without View Transitions get a plain fade when the screen changes.
  const fallbackFade = !supportsViewTransitions && seen.size > 0;
  const screen: Screen =
    location.pathname === "/"
      ? "home"
      : location.pathname === "/search"
        ? "search"
        : location.pathname === "/business"
          ? "manage"
          : location.pathname.startsWith("/business/")
            ? location.pathname.includes("/manage")
              ? "manage"
              : "business"
            : "home";

  // Business/auth/dev screens retain their own keyed content boundary. Customer
  // screens use CustomerLayout instead, whose nav is outside this boundary.
  const screenContent = (children: ReactNode) => (
    <RouteContent entering={entering} fallbackFade={fallbackFade}>
      {children}
    </RouteContent>
  );

  return (
    <>
      <AppErrorBoundary fallback={routeError}>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/auth/login" element={screenContent(<LoginScreen />)} />
            <Route path="/auth/otp" element={screenContent(<OtpScreen />)} />
            <Route path="/auth/role" element={screenContent(<RoleScreen />)} />
            <Route path="/staff/invitations" element={screenContent(<StaffInvitationScreen />)} />
          </Route>
          <Route element={<AdminLayout theme={theme} onToggleTheme={toggleTheme} />}>
            <Route path="/admin/login" element={<AdminLoginScreen />} />
            <Route path="/admin" element={<AdminScreen section="overview" />} />
            <Route path="/admin/content/:slug" element={<AdminScreen section="content" />} />
            <Route path="/admin/:section" element={<AdminScreen />} />
          </Route>
          <Route element={<AppLayout />}>
            <Route element={<CustomerLayout entering={entering} fallbackFade={fallbackFade} />}>
              <Route path="/" element={<HomeScreen onOpenBusiness={openBusiness} />} />
              <Route path="/search" element={<SearchScreen onOpenBusiness={openBusiness} />} />
              <Route path="/profile/content/:slug" element={<ContentScreen />} />
              <Route element={<ProtectedLayout />}>
                <Route path="/appointments" element={<AppointmentsScreen />} />
                <Route path="/profile" element={<ProfileScreen theme={theme} onToggleTheme={toggleTheme} />} />
                <Route path="/profile/notifications" element={<NotificationsScreen />} />
                <Route path="/profile/support" element={<SupportScreen />} />
                <Route path="/profile/favorites" element={<FavoritesScreen />} />
                <Route path="/profile/reviews" element={<ReviewsScreen />} />
                <Route path="/profile/offers" element={<OffersScreen />} />
                <Route path="/profile/invite" element={<InviteScreen />} />
                <Route path="/profile/location" element={<LocationScreen />} />
                <Route path="/profile/whats-new" element={<WhatsNewScreen />} />
                <Route path="/profile/feedback" element={<FeedbackScreen />} />
                <Route path="/settings" element={<SettingsScreen />} />
              </Route>
            </Route>
            <Route element={<BusinessManagementLayout />}>
              <Route path="/business/new" element={screenContent(<BusinessNewScreen />)} />
              <Route
                path="/business/:id/manage/:section"
                element={screenContent(<BusinessManagementScreen />)}
              />
              <Route
                path="/business/:id/manage"
                element={screenContent(<BusinessManagementScreen />)}
              />
              <Route path="/business" element={screenContent(<ManageScreen entering={entering} />)} />
            </Route>
            <Route
              path="/business/:id"
              element={screenContent(<BusinessRoute onBack={() => {
                const from = (location.state as { from?: string } | null)?.from;
                if (from) navigate(from, false, true);
                else navigate("/", true);
              }} />)}
            />
            <Route
              path="/dev/ui"
              element={screenContent(
                UiGallery ? (
                  <UiGallery
                    theme={theme}
                    onToggleTheme={toggleTheme}
                    onBack={() => navigate("/")}
                  />
                ) : (
                  <Navigate to="/" replace />
                ),
              )}
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppErrorBoundary>
      <CitySelectionGate />
      <ReleaseUpdateGate />
      {DevPanel && !isUiGallery && (
        <Suspense fallback={null}>
          <DevPanel
            screen={screen}
            onScreenChange={(next) => navigate(screenPath[next])}
            onNavigate={navigate}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </Suspense>
      )}
    </>
  );
}

function BusinessRoute({ onBack }: { onBack: () => void }) {
  const { id = "" } = useParams();
  return <BusinessScreen id={id} onBack={onBack} />;
}
