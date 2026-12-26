import { useEffect, useState } from "react";
import {
  listNotifications,
  markAllNotificationsRead,
  notificationChangeEvent,
  setNotificationRead,
  type NotificationItem,
} from "@/lib/notifications";
import { useSession } from "./session";

interface NotificationSnapshot {
  userId: string | null;
  items: NotificationItem[];
}

/** Live local inbox subscription; events are scoped to the current account. */
export function useNotifications() {
  const { session } = useSession();
  const [snapshot, setSnapshot] = useState<NotificationSnapshot>(() => ({
    userId: session.userId,
    items: listNotifications(session.userId),
  }));

  useEffect(() => {
    let active = true;
    const update = () => {
      if (active) setSnapshot({ userId: session.userId, items: listNotifications(session.userId) });
    };
    Promise.resolve().then(update);
    window.addEventListener(notificationChangeEvent(), update);
    window.addEventListener("storage", update);
    return () => {
      active = false;
      window.removeEventListener(notificationChangeEvent(), update);
      window.removeEventListener("storage", update);
    };
  }, [session.userId]);

  const items = snapshot.userId === session.userId
    ? snapshot.items
    : listNotifications(session.userId);
  const reload = () => setSnapshot({ userId: session.userId, items: listNotifications(session.userId) });
  const setRead = (id: string, read: boolean) => {
    if (!session.userId) return;
    setNotificationRead(id, session.userId, read);
    reload();
  };
  const markAllRead = () => {
    if (!session.userId) return;
    markAllNotificationsRead(session.userId);
    reload();
  };

  return {
    items,
    hasUnread: items.some((item) => !item.read),
    unreadCount: items.filter((item) => !item.read).length,
    setRead,
    markAllRead,
    reload,
  };
}
