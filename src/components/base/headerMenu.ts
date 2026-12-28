import { IconHeadset, IconLogin, IconMapPin, IconMoon, IconStar, IconSun, IconUser, IconUsers, type Icon } from "@tabler/icons-react";
import { t } from "@/i18n";
import { loginPath } from "@/lib/routes";

/**
 * One header-menu entry. The avatar menu is built from a config list of these
 * items, so new destinations/actions can be added without touching the render.
 */
export type HeaderMenuItem =
  | { id: string; kind: "link"; label: string; icon: Icon; href: string }
  | { id: string; kind: "switch"; label: string; icon: Icon; checked: boolean; onChange: (checked: boolean) => void }
  | { id: string; kind: "action"; label: string; icon: Icon; onSelect: () => void }
  | { id: string; kind: "divider" };

/**
 * Builds the avatar-menu config. Signed-in users get Profile plus the four
 * profile destinations (location, reviews, invite, support — the same
 * routes as the Profile page), a divider, then the theme switch. Guests
 * get Login, the divider, and the theme switch. The header role switch
 * stays in the header itself (D117), not in this menu.
 */
export function buildHeaderMenuItems({
  signedIn,
  dark,
  onToggleTheme,
}: {
  signedIn: boolean;
  dark: boolean;
  onToggleTheme: () => void;
}): HeaderMenuItem[] {
  const themeItem: HeaderMenuItem = {
    id: "theme",
    kind: "switch",
    label: t("header.theme"),
    icon: dark ? IconMoon : IconSun,
    checked: dark,
    onChange: () => onToggleTheme(),
  };
  const primary: HeaderMenuItem[] = signedIn
    ? [
        { id: "profile", kind: "link", label: t("home.nav.profile"), icon: IconUser, href: "/profile" },
        { id: "location", kind: "link", label: t("profile.account.location"), icon: IconMapPin, href: "/profile/location" },
        { id: "reviews", kind: "link", label: t("profile.activity.reviews"), icon: IconStar, href: "/profile/reviews" },
        { id: "invite", kind: "link", label: t("header.inviteFriends"), icon: IconUsers, href: "/profile/invite" },
        { id: "support", kind: "link", label: t("profile.program.support"), icon: IconHeadset, href: "/profile/support" },
      ]
    : [{ id: "login", kind: "link", label: t("auth.loginTitle"), icon: IconLogin, href: loginPath("/profile") }];
  return [...primary, { id: "divider", kind: "divider" }, themeItem];
}
