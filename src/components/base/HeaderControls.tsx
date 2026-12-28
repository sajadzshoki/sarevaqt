import * as Popover from "@radix-ui/react-popover";
import { IconBell, IconBriefcase, IconLogin, IconMoon, IconSun, IconUser, IconUsers, type Icon } from "@tabler/icons-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Avatar } from "@/components/base/Avatar";
import { IconButton } from "@/components/base/IconButton";
import { Switch } from "@/components/base/Switch";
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

interface RoleSwitchProps {
  overPhoto?: boolean;
  onSurface?: boolean;
}

/**
 * The original header role switch, unchanged: two navigation states, not an
 * account-role mutation — customer app or the signed-in owner's/staff
 * member's workspace. It sits in the main header beside the notifications
 * button (its original placement, restored by D117). Admin and
 * ordinary customers deliberately do not get this control.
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

/**
 * One header-menu entry. The avatar menu is built from a config list of these
 * items, so new destinations/actions can be added without touching the render.
 */
export type HeaderMenuItem =
  | { id: string; kind: "link"; label: string; icon: Icon; href: string }
  | { id: string; kind: "switch"; label: string; icon: Icon; checked: boolean; onChange: (checked: boolean) => void }
  | { id: string; kind: "action"; label: string; icon: Icon; onSelect: () => void };

/**
 * Single profile avatar at the far physical left of the header (item 16).
 * Signed-in users get profile and the theme switch; guests get only login
 * and the theme switch. Notifications and the role switch keep their own
 * header controls beside it. The menu is built from a HeaderMenuItem config.
 */
export function ProfileMenuButton() {
  const navigate = useNavigate();
  const { session } = useSession();
  const [theme, toggleTheme] = useTheme();
  const [open, setOpen] = useState(false);
  const dark = theme === "dark";
  const signedIn = Boolean(session.userId);

  const go = (href: string) => {
    setOpen(false);
    navigate(href);
  };

  const themeItem: HeaderMenuItem = {
    id: "theme",
    kind: "switch",
    label: t("header.theme"),
    icon: dark ? IconMoon : IconSun,
    checked: dark,
    onChange: () => toggleTheme(),
  };

  const items: HeaderMenuItem[] = signedIn
    ? [
        { id: "profile", kind: "link", label: t("home.nav.profile"), icon: IconUser, href: "/profile" },
        themeItem,
      ]
    : [
        { id: "login", kind: "link", label: t("auth.loginTitle"), icon: IconLogin, href: loginPath("/profile") },
        themeItem,
      ];

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label={t("header.profileMenu")}
          data-profile-menu
          className="pressable relative grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {/* xs visual height matches the header RoleSwitch (38px);
              this 44px trigger button keeps the minimum touch target. */}
          <Avatar
            src={session.avatarUrl}
            userId={session.userId}
            name={session.name}
            phone={session.phone}
            size="xs"
          />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={t("header.profileMenu")}
          className="ui-popover-content w-64 p-2"
          align="end"
          sideOffset={8}
        >
          <ul className="flex flex-col gap-1">
            {items.map((item) => {
              const ItemIcon = item.icon;
              return (
                <li key={item.id}>
                  {item.kind === "switch" ? (
                    <div className="flex min-h-12 items-center justify-between gap-3 rounded-sm px-2 py-1">
                      <span className="flex min-w-0 items-center gap-2 text-body text-text">
                        <ItemIcon className="icon-md shrink-0 text-primary" aria-hidden="true" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <Switch checked={item.checked} onChange={item.onChange} label={item.label} />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (item.kind === "link" ? go(item.href) : item.onSelect())}
                      className="pressable flex min-h-12 w-full items-center gap-2 rounded-sm px-2 text-body text-text hover:bg-surface-2 focus-visible:bg-surface-2 focus-visible:outline-none"
                    >
                      <ItemIcon className="icon-md shrink-0 text-primary" aria-hidden="true" />
                      {item.label}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
