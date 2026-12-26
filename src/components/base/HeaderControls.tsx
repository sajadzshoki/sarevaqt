import { IconBell, IconBriefcase, IconMoon, IconSun, IconUser, IconUsers } from "@tabler/icons-react";
import { useLocation, useNavigate } from "react-router";
import { IconButton } from "@/components/base/IconButton";
import { useSession } from "@/composables/session";
import { useNotifications } from "@/composables/useNotifications";
import { t } from "@/i18n";
import { loginPath } from "@/lib/routes";
import { useTheme } from "@/lib/useTheme";
import { cn } from "@/utils/cn";

interface NotificationsButtonProps {
  dot?: boolean;
  overPhoto?: boolean;
  onSurface?: boolean;
}

/** Shared notification destination; guest users are returned here after login. */
export function NotificationsButton({ dot = false, overPhoto = false, onSurface = false }: NotificationsButtonProps) {
  const navigate = useNavigate();
  const { session } = useSession();
  const { hasUnread } = useNotifications();
  const target = "/profile/notifications";
  return (
    <IconButton
      label={t("common.notifications")}
      dot={dot || hasUnread}
      variant={overPhoto ? "scrim" : "plain"}
      onSurface={onSurface}
      onClick={() => navigate(session.userId ? target : loginPath(target))}
    >
      <IconBell className="icon-lg" aria-hidden="true" />
    </IconButton>
  );
}

interface ThemeToggleProps {
  overPhoto?: boolean;
  onSurface?: boolean;
}

/** Shared light/dark control; the external store keeps all header instances in sync. */
export function ThemeToggleButton({ overPhoto = false, onSurface = false }: ThemeToggleProps) {
  const [theme, toggleTheme] = useTheme();
  const dark = theme === "dark";
  return (
    <IconButton
      label={dark ? t("header.lightTheme") : t("header.darkTheme")}
      variant={overPhoto ? "scrim" : "plain"}
      onSurface={onSurface}
      onClick={toggleTheme}
      aria-pressed={dark}
    >
      {dark ? <IconSun className="icon-lg" aria-hidden="true" /> : <IconMoon className="icon-lg" aria-hidden="true" />}
    </IconButton>
  );
}

interface RoleSwitchProps {
  overPhoto?: boolean;
  onSurface?: boolean;
}

/**
 * Two navigation states, not an account-role mutation: customer app or the
 * signed-in owner's/staff member's workspace. Admin and ordinary customers
 * deliberately do not get this control.
 */
export function RoleSwitch({ overPhoto = false, onSurface = false }: RoleSwitchProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { session } = useSession();
  const canSwitch = (session.role === "business" || session.role === "staff")
    && Boolean(session.userId && session.businessId);
  if (!canSwitch) return null;

  const workspace = location.pathname === "/business"
    || (location.pathname.startsWith("/business/") && /\/manage(?:\/|$)/.test(location.pathname));
  const overPhotoSurface = overPhoto && !onSurface;
  const buttonClass = (active: boolean) => cn(
    "pressable grid size-8 place-items-center rounded-md transition-motion",
    active ? "bg-primary text-on-primary" : overPhotoSurface ? "text-on-primary" : "text-text-muted",
  );

  return (
    <div
      role="group"
      aria-label={t("header.roleSwitch")}
      data-role-switch
      className={cn(
        "flex shrink-0 items-center gap-0.5 rounded-lg border p-0.5",
        overPhotoSurface ? "border-white/20 bg-scrim" : "border-border bg-gradient-card",
      )}
    >
      <button
        type="button"
        aria-label={t("header.roleCustomer")}
        aria-pressed={!workspace}
        title={t("header.roleCustomer")}
        onClick={() => navigate("/")}
        className={buttonClass(!workspace)}
      >
        <IconUser className="icon-sm" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={session.role === "staff" ? t("header.roleStaff") : t("header.roleBusiness")}
        aria-pressed={workspace}
        title={session.role === "staff" ? t("header.roleStaff") : t("header.roleBusiness")}
        onClick={() => navigate("/business")}
        className={buttonClass(workspace)}
      >
        {session.role === "staff"
          ? <IconUsers className="icon-sm" aria-hidden="true" />
          : <IconBriefcase className="icon-sm" aria-hidden="true" />}
      </button>
    </div>
  );
}
