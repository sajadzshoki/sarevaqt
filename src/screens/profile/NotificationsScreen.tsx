import { IconBell } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { ListRow } from "@/components/base/ListRow";
import { PageHeader } from "@/components/profile/PageHeader";
import { useHomeData } from "@/composables/useHomeData";
import { t } from "@/i18n";

/** Lightweight notification status destination for the Profile account row. */
export function NotificationsScreen() {
  const navigate = useNavigate();
  const home = useHomeData();
  return (
    <main className="flex flex-col gap-4 p-4 pb-nav pt-safe">
      <PageHeader
        title={t("profile.notifications.title")}
        description={t("profile.notifications.description")}
        onBack={() => navigate("/profile")}
      />
      <Card>
        <ListRow
          leading={<span className="grid size-10 place-items-center rounded-full bg-surface-2"><IconBell className="icon-lg text-primary" aria-hidden="true" /></span>}
          title={t("common.notifications")}
          subtitle={home.hasUnreadNotifications ? t("profile.notifications.unread") : t("profile.notifications.empty")}
          trailing={home.hasUnreadNotifications ? <span className="size-2 rounded-full bg-danger" aria-label={t("profile.account.unread")} /> : undefined}
        />
      </Card>
      <EmptyState message={t("profile.notifications.empty")} />
    </main>
  );
}
