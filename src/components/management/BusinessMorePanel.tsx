import { IconChevronLeft, IconPackage, IconSettings } from "@tabler/icons-react";
import { Link } from "react-router";
import { ListRow } from "@/components/base/ListRow";
import { ManagementPanel } from "@/components/management/ManagementPanel";
import { useSession } from "@/composables/session";
import { t } from "@/i18n";

/** Route-backed destination for the business panel's secondary destinations. */
export function BusinessMorePanel({ businessId, onBack }: { businessId: string; onBack: () => void }) {
  const { session } = useSession();
  if (session.role === "staff") {
    return <p role="alert" className="text-small text-danger">{t("manage.panel.forbidden")}</p>;
  }
  const base = `/business/${encodeURIComponent(businessId)}/manage`;
  const destinations = [
    {
      to: `${base}/packages`,
      title: t("manage.nav.packages"),
      subtitle: t("manage.panel.packagesDescription"),
      icon: IconPackage,
    },
    {
      to: `${base}/settings`,
      title: t("manage.nav.settings"),
      subtitle: t("manage.panel.settingsDescription"),
      icon: IconSettings,
    },
  ];
  return (
    <ManagementPanel
      businessId={businessId}
      title={t("manage.nav.more")}
      description={t("manage.nav.moreDescription")}
      onBack={onBack}
    >
      {() => (
        <div className="flex flex-col gap-3">
          {destinations.map((destination) => {
            const Glyph = destination.icon;
            return (
              <Link key={destination.to} to={destination.to} className="block rounded-lg focus-ring">
                <ListRow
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
        </div>
      )}
    </ManagementPanel>
  );
}
