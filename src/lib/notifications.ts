import { t, type MessageKey } from "@/i18n";
import type { Booking, BookingStatus, BusinessDetail } from "@/types/models";

export type BookingNotificationKind = "booking.created" | "booking.status_changed";

export interface NotificationItem {
  id: string;
  kind: BookingNotificationKind;
  recipientUserId: string;
  bookingId: string;
  businessId: string;
  businessName: string;
  status: BookingStatus;
  previousStatus?: BookingStatus;
  titleKey: MessageKey;
  messageKey: MessageKey;
  createdAt: string;
  read: boolean;
}

export interface BookingNotificationInput {
  booking: Booking;
  business: BusinessDetail;
  previousStatus?: BookingStatus;
  createdAt?: string;
}

interface NotificationDefinition {
  titleKey: MessageKey;
  messageKey: MessageKey;
  recipients: (input: BookingNotificationInput) => string[];
}

function bookingRecipients({ booking, business }: BookingNotificationInput): string[] {
  const userIds = new Set<string>();
  if (booking.customerId) userIds.add(booking.customerId);
  if (business.ownerId) userIds.add(business.ownerId);
  const staff = booking.staffId
    ? business.staff?.find((member) => member.id === booking.staffId)
    : undefined;
  // Staff receive only an appointment assigned to their own staff record.
  if (staff?.userId) userIds.add(staff.userId);
  return [...userIds];
}

/** Event definition → message template → recipients; new events only need a definition. */
export const notificationDefinitions: Record<BookingNotificationKind, NotificationDefinition> = {
  "booking.created": {
    titleKey: "notifications.createdTitle",
    messageKey: "notifications.createdMessage",
    recipients: bookingRecipients,
  },
  "booking.status_changed": {
    titleKey: "notifications.statusTitle",
    messageKey: "notifications.statusMessage",
    recipients: bookingRecipients,
  },
};

const STORAGE_KEY = "sarvaght:notifications";
const CHANGE_EVENT = "sarvaght:notifications-change";
let sequence = 0;

function readAll(): NotificationItem[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is NotificationItem => {
      if (typeof item !== "object" || item === null) return false;
      const candidate = item as Partial<NotificationItem>;
      return typeof candidate.id === "string" && typeof candidate.recipientUserId === "string"
        && typeof candidate.bookingId === "string" && typeof candidate.createdAt === "string";
    });
  } catch {
    return [];
  }
}

function changed(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

function writeAll(items: NotificationItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(-200)));
  } catch {
    // The inbox remains usable for this session when storage is unavailable.
  }
  changed();
}

export function listNotifications(userId: string | null): NotificationItem[] {
  if (!userId) return [];
  return readAll()
    .filter((item) => item.recipientUserId === userId)
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function publishBookingNotification(kind: BookingNotificationKind, input: BookingNotificationInput): void {
  const definition = notificationDefinitions[kind];
  const createdAt = input.createdAt ?? new Date().toISOString();
  const items = readAll();
  for (const recipientUserId of definition.recipients(input)) {
    sequence += 1;
    items.push({
      id: `notification-${Date.now()}-${sequence}`,
      kind,
      recipientUserId,
      bookingId: input.booking.id,
      businessId: input.booking.businessId,
      businessName: input.booking.businessName || input.business.name,
      status: input.booking.status,
      ...(input.previousStatus ? { previousStatus: input.previousStatus } : {}),
      titleKey: definition.titleKey,
      messageKey: definition.messageKey,
      createdAt,
      read: false,
    });
  }
  if (items.length !== readAll().length) writeAll(items);
}

export function setNotificationRead(id: string, userId: string, read: boolean): void {
  const items = readAll();
  let found = false;
  const next = items.map((item) => {
    if (item.id !== id || item.recipientUserId !== userId) return item;
    found = true;
    return { ...item, read };
  });
  if (found) writeAll(next);
}

export function markAllNotificationsRead(userId: string): void {
  const items = readAll();
  let found = false;
  const next = items.map((item) => {
    if (item.recipientUserId !== userId || item.read) return item;
    found = true;
    return { ...item, read: true };
  });
  if (found) writeAll(next);
}

export function statusMessageKey(status: BookingStatus): MessageKey {
  switch (status) {
    case "checkout": return "appointments.status.checkout";
    case "confirmed": return "appointments.status.confirmed";
    case "in_progress": return "appointments.status.inProgress";
    case "completed": return "appointments.status.completed";
    case "cancelled": return "appointments.status.cancelled";
    case "no_show": return "appointments.status.noShow";
  }
}

export function notificationText(item: NotificationItem): { title: string; description: string } {
  return {
    title: t(item.titleKey),
    description: t(item.messageKey, {
      business: item.businessName,
      status: t(statusMessageKey(item.status)),
    }),
  };
}

export function notificationChangeEvent(): string {
  return CHANGE_EVENT;
}
