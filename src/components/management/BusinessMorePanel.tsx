import {
  IconBriefcase,
  IconCalendarEvent,
  IconChevronLeft,
  IconGift,
  IconHeadset,
  IconLogout,
  IconPackage,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Card } from "@/components/base/Card";
import { ListRow } from "@/components/base/ListRow";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";

/**
 * The business panel's «بیشتر» hub: grouped links to the existing panel
 * sections (services, schedule, staff, packages, settings), the invite
 * code on the dashboard, support, and sign-out.
 */
export function BusinessMorePanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session, logout } = useSession();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  if (session.role === "staff") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }

  const base = `/business/${encodeURIComponent(businessId)}/manage`;
  const destinations = [
    { to: `${base}/services`, title: t("manage.quick.services"), subtitle: t("manage.quick.servicesHint"), icon: IconBriefcase },
    { to: `${base}/schedule`, title: t("manage.quick.schedule"), subtitle: t("manage.quick.scheduleHint"), icon: IconCalendarEvent },
    { to: `${base}/staff`, title: t("manage.quick.staff"), subtitle: t("manage.quick.staffHint"), icon: IconUsers },
    { to: `${base}/packages`, title: t("manage.nav.packages"), subtitle: t("manage.panel.packagesDescription"), icon: IconPackage },
    { to: `${base}/settings`, title: t("manage.nav.settings"), subtitle: t("manage.panel.settingsDescription"), icon: IconSettings },
    { to: "/business#business-referral-card", title: t("manage.more.inviteCode"), subtitle: t("manage.more.inviteCodeHint"), icon: IconGift },
    { to: "/profile/support", title: t("manage.more.support"), subtitle: t("manage.more.supportHint"), icon: IconHeadset },
  ];

  const signOut = async () => {
    setError("");
    setSigningOut(true);
    try {
      await logout();
      navigate("/auth/login", { replace: true });
    } catch {
      setError(t("auth.authError"));
      setSigningOut(false);
    }
  };

  return (
    <ManagementPanel
      businessId={businessId}
      title={t("manage.nav.more")}
      description=""
      onBack={onBack}
    >
      {() => (
        <div className="flex flex-col gap-3">
          <Card className="flex flex-col divide-y divide-border p-2">
            {destinations.map((destination) => {
              const Glyph = destination.icon;
              return (
                <Link key={destination.to} to={destination.to} className="block rounded-md focus-ring">
                  <ListRow
                    flat
                    leading={(
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-primary">
                        <Glyph className="icon-lg" aria-hidden="true" />
                      </span>
                    )}
                    title={destination.title}
                    subtitle={destination.subtitle}
                    trailing={<IconChevronLeft className="icon-md text-text-muted" aria-hidden="true" />}
                  />
                </Link>
              );
            })}
          </Card>
          <Card className="p-2">
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={signingOut}
              className="pressable flex w-full items-center gap-2 rounded-md p-2 text-start focus-ring"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2 text-danger">
                <IconLogout className="icon-lg" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 ps-1">
                <span className="block truncate text-body font-bold text-danger">
                  {signingOut ? t("common.loading") : t("auth.logout")}
                </span>
              </span>
            </button>
          </Card>
          {error ? <p role="alert" className="text-small text-danger">{error}</p> : null}
        </div>
      )}
    </ManagementPanel>
  );
}
