import { IconAdjustmentsHorizontal, IconMoon, IconSun, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { useDevPanel } from "@/composables/useDevPanel";
import { useSession } from "@/composables/session";
import { t, type MessageKey } from "@/i18n";
import { homeForRole } from "@/lib/routes";
import type { Theme } from "@/lib/useTheme";
import type { Role, Session } from "@/types/models";
import type { Screen } from "@/screens/types";
import { cn } from "@/utils/cn";

const roles: { id: Exclude<Role, "guest">; labelKey: MessageKey }[] = [
  { id: "customer", labelKey: "dev.roles.customer" },
  { id: "business", labelKey: "dev.roles.business" },
  { id: "staff", labelKey: "dev.roles.staff" },
  { id: "admin", labelKey: "dev.roles.admin" },
];

const roleLabels: Record<Role, MessageKey> = {
  guest: "dev.roles.guest",
  customer: "dev.roles.customer",
  business: "dev.roles.business",
  staff: "dev.roles.staff",
  admin: "dev.roles.admin",
};

const itemClass = "flex min-h-11 w-full items-center gap-2 rounded-sm px-3 text-small text-on-tool";
const fieldClass = "min-h-11 w-full rounded-sm border border-border bg-tool-active px-3 text-small text-on-tool";
const labelClass = "flex flex-col gap-1 text-small text-on-tool";

interface DevPanelProps {
  /** Kept for the existing App integration; the reduced panel has no screen shortcuts. */
  screen: Screen;
  onScreenChange: (screen: Screen) => void;
  onNavigate: (path: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

function workspaceFor(role: Role, session: Session): string {
  // Switching to business lands on the panel home (homeForRole → /business),
  // matching the header role switch; staff keep their schedule workspace.
  if (role === "staff" && session.businessId) {
    return `/business/${encodeURIComponent(session.businessId)}/manage/schedule`;
  }
  return homeForRole(role);
}

/** Minimal developer-only edge drawer; closed on every viewport by default. */
export function DevPanel({ onNavigate, theme, onToggleTheme }: DevPanelProps) {
  const [open, setOpen] = useState(false);
  const { session, replace } = useSession();
  const { testUsers } = useDevPanel();
  const ThemeIcon = theme === "dark" ? IconSun : IconMoon;

  const chooseRole = (role: Exclude<Role, "guest">) => {
    const next: Session = {
      ...session,
      role,
      adminAuthenticated: role === "admin" ? session.adminAuthenticated === true : false,
      ...(role === "customer" ? { businessId: null } : {}),
    };
    replace(next);
    onNavigate(workspaceFor(role, next));
  };

  const chooseUser = (userId: string) => {
    const user = testUsers.find((item) => item.id === userId);
    if (!user) return;
    const next: Session = {
      role: user.role,
      userId: user.id,
      adminAuthenticated: user.role === "admin",
      cityId: user.cityId,
      citySelected: true,
      neighborhoodId: null,
      phone: user.phone ?? "",
      name: user.name,
      avatarUrl: null,
      lat: null,
      lng: null,
      passwordSet: false,
      businessId: user.businessId ?? null,
      businessMode: user.businessMode ?? null,
    };
    replace(next);
    onNavigate(workspaceFor(user.role, next));
  };

  return (
    <aside aria-label={t("preview.label")} className="vt-tool fixed end-0 top-1/2 z-50 -translate-y-1/2">
      {open ? (
        <div className="me-2 flex max-h-dvh w-64 flex-col gap-3 overflow-y-auto rounded-md bg-tool p-2 text-on-tool">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-body font-bold">{t("dev.label")}</h2>
            <button type="button" aria-label={t("preview.close")} onClick={() => setOpen(false)} className={itemClass}>
              <IconX className="icon-sm" aria-hidden="true" />
            </button>
          </div>

          <section className="flex flex-col gap-2" aria-label={t("dev.session")}>
            <h3 className="text-small font-bold">{t("dev.session")}</h3>
            <div className="flex flex-col gap-1" role="group" aria-label={t("dev.role")}>
              <span>{t("dev.role")}</span>
              <div className="flex flex-wrap gap-1.5">
                {roles.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    aria-pressed={session.role === role.id}
                    onClick={() => chooseRole(role.id)}
                    className={cn(
                      "pressable min-h-9 rounded-sm px-3 text-small",
                      session.role === role.id ? "bg-tool-active font-bold text-on-tool" : "text-on-tool/70",
                    )}
                  >
                    {t(role.labelKey)}
                  </button>
                ))}
              </div>
            </div>
            <label className={labelClass}>
              {t("dev.testUser")}
              <select aria-label={t("dev.testUser")} value={session.userId ?? ""} onChange={(event) => chooseUser(event.target.value)} className={fieldClass}>
                <option value="">{t("dev.chooseUser")}</option>
                {testUsers.map((user) => <option key={user.id} value={user.id}>{user.name} · {t(roleLabels[user.role])}</option>)}
              </select>
            </label>
          </section>

          <section className="flex flex-col gap-2" aria-label={t("dev.display")}>
            <h3 className="text-small font-bold">{t("dev.display")}</h3>
            <button type="button" onClick={onToggleTheme} className={cn(itemClass, "bg-tool-active")}>
              <ThemeIcon className="icon-sm" aria-hidden="true" />
              {t(theme === "dark" ? "preview.light" : "preview.dark")}
            </button>
          </section>
        </div>
      ) : (
        <button type="button" aria-label={t("preview.open")} onClick={() => setOpen(true)} className="flex size-11 items-center justify-end text-on-tool">
          <span className="flex h-11 w-6 items-center justify-center rounded-s-md bg-tool">
            <IconAdjustmentsHorizontal className="icon-sm" aria-hidden="true" />
          </span>
        </button>
      )}
    </aside>
  );
}
