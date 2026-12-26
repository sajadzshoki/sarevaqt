import {
  IconCalendarEvent,
  IconCalendarEventFilled,
  IconHeart,
  IconHeartFilled,
  IconHome,
  IconHomeFilled,
  IconSearch,
  IconUser,
  IconUserFilled,
} from "@tabler/icons-react";
import { useLocation, useNavigate } from "react-router";
import { BottomNav, type NavItem } from "@/components/base/BottomNav";
import { t } from "@/i18n";

const items: NavItem[] = [
  { id: "home", label: t("home.nav.home"), icon: IconHome, activeIcon: IconHomeFilled },
  { id: "search", label: t("home.nav.search"), icon: IconSearch },
  { id: "appointments", label: t("home.nav.appointments"), icon: IconCalendarEvent, activeIcon: IconCalendarEventFilled },
  { id: "favorites", label: t("home.nav.favorites"), icon: IconHeart, activeIcon: IconHeartFilled },
  { id: "profile", label: t("home.nav.profile"), icon: IconUser, activeIcon: IconUserFilled },
];

const paths: Record<string, string> = {
  home: "/",
  search: "/search",
  appointments: "/appointments",
  favorites: "/profile/favorites",
  profile: "/profile",
};

/** Shared customer navigation; the approved visual bar remains unchanged. */
export function CustomerBottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  // Customer tabs intentionally use the router directly. The shared layout keeps
  // this nav outside the root View Transition, so no snapshot/name is involved.
  const value = location.pathname === "/"
    ? "home"
    : location.pathname.startsWith("/search")
      ? "search"
      : location.pathname.startsWith("/appointments")
        ? "appointments"
        : location.pathname.startsWith("/profile/favorites")
          ? "favorites"
          : location.pathname.startsWith("/profile")
            ? "profile"
            : "home";
  return (
    <BottomNav
      label={t("home.nav.label")}
      items={items}
      value={value}
      onChange={(id) => navigate(paths[id])}
    />
  );
}
