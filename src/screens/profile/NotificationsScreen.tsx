import { IconBell, IconCheck } from "@tabler/icons-react";
import { useNavigate } from "react-router";
import { Button } from "@/components/base/Button";
import { Card } from "@/components/base/Card";
import { EmptyState } from "@/components/base/EmptyState";
import { PageHeader } from "@/components/profile/PageHeader";
import { useNotifications } from "@/composables/useNotifications";
import { t } from "@/i18n";
import { formatJalaliDate, formatTime } from "@/lib/format";
import noNotificationsImage from "@/assets/media/illustrations/no-notifications.webp";
import { notificationText } from "@/lib/notifications";

/** Event-driven in-app inbox. Real push and server synchronization are intentionally deferred. */
export function NotificationsScreen() {
  const navigate = useNavigate();
  const { items, hasUnread, setRead, markAllRead } = useNotifications();

  return (
    <main className="flex flex-col gap-4 px-4 pb-nav">
      <PageHeader title={t("profile.notifications.title")} onBack={() => navigate("/profile")} />
      {items.length > 0 ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-small text-text-muted">
            {hasUnread ? t("profile.notifications.unread") : t("profile.notifications.empty")}
          </p>
          <Button variant="soft" size="sm" disabled={!hasUnread} onClick={markAllRead} iconStart={<IconCheck className="icon-sm" aria-hidden="true" />}>
            {t("notifications.markAllRead")}
          </Button>
        </div>
      ) : null}
      {items.length === 0 ? (
        <EmptyState message={t("notifications.empty")} image={noNotificationsImage} />
      ) : (
        <ul className="flex flex-col gap-3" aria-live="polite">
          {items.map((item) => {
            const content = notificationText(item);
            return (
              <li key={item.id}>
                <Card className="flex flex-col gap-3 p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-2">
                      <IconBell className="icon-lg text-primary" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="text-body font-bold text-text">{content.title}</h2>
                        {!item.read ? <span className="size-2 rounded-full bg-danger" aria-label={t("notifications.unread")} /> : null}
                      </div>
                      <p className="mt-1 text-small text-text-muted">{content.description}</p>
                      <p className="mt-2 text-small text-text-muted">
                        {formatJalaliDate(item.createdAt)} · {formatTime(item.createdAt)}
                      </p>
                    </div>
                  </div>
                  <Button variant="soft" size="sm" onClick={() => setRead(item.id, !item.read)}>
                    {item.read ? t("notifications.markUnread") : t("notifications.markRead")}
                  </Button>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
