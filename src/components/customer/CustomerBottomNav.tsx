import {
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconHeart,
  IconHeartFilled,
  IconHome,
  IconHomeFilled,
  IconSearch,
} from "@tabler/icons-react";
import { useLocation, useNavigate } from "react-router";
import { BottomNav, type NavItem } from "@/components/base/BottomNav";
import { t } from "@/i18n";

// Profile lives in the header now, so the customer bar has four destinations.
const items: NavItem[] = [
  { id: "home", label: t("home.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "search", label: t("home.nav.search"), icon: IconSearch },
  { id: "appointments", label: t("home.nav.appointments"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
  { id: "favorites", label: t("home.nav.favorites"), icon: IconHeart, activeIcon: IconHeartFilled },
];

const paths: Record<string, string> = {
  home: "/",
  search: "/search",
  appointments: "/appointments",
  favorites: "/profile/favorites",
};

/** Shared customer navigation; the approved visual bar remains unchanged. */
export function CustomerBottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const onSearch = location.pathname.startsWith("/search");
  // Customer tabs intentionally use the router directly. The shared layout keeps
  // this nav outside the root View Transition, so no snapshot/name is involved.
  // Profile (header destination) intentionally has no active tab here.
  const value = location.pathname === "/"
    ? "home"
    : onSearch
      ? "search"
      : location.pathname.startsWith("/appointments")
        ? "appointments"
        : location.pathname.startsWith("/profile/favorites")
          ? "favorites"
          : "";
  return (
    <BottomNav
      label={t("home.nav.label")}
      items={items}
      value={value}
      hideOnScroll={onSearch}
      onChange={(id) => navigate(paths[id])}
    />
  );
}
