import { t, type MessageKey } from "@/i18n";
import type { Booking, BookingStatus, BusinessDetail, BusinessStatus, Staff, StaffInvitationStatus } from "@/types/models";

export type BookingNotificationKind = "booking.created" | "booking.status_changed";
export type NotificationKind = BookingNotificationKind | "business.status_changed" | "business.category_change_requested" | "staff.invitation" | "announcement";

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  recipientUserId: string;
  /** Business-status notifications have no booking id. */
  bookingId?: string;
  businessId: string;
  businessName: string;
  status?: BookingStatus;
  businessStatus?: BusinessStatus;
  staffName?: string;
  invitationStatus?: StaffInvitationStatus;
  previousStatus?: BookingStatus;
  reason?: string;
  titleKey: MessageKey;
  messageKey: MessageKey;
  /** Admin announcement copy; overrides the i18n keys when present. */
  title?: string;
  body?: string;
  fromCategory?: string;
  toCategory?: string;
  categoryChangeRequestId?: string;
  categoryChangeStatus?: "pending" | "approved" | "rejected" | "replaced";
  createdAt: string;
  read: boolean;
}

export interface BookingNotificationInput {
  booking: Booking;
  business: BusinessDetail;
  previousStatus?: BookingStatus;
  createdAt?: string;
}

export interface BusinessStatusNotificationInput {
  business: BusinessDetail;
  status: BusinessStatus;
  reason?: string;
  createdAt?: string;
}

export interface StaffInvitationNotificationInput {
  recipientUserId: string;
  business: BusinessDetail;
  staff: Staff;
  status: StaffInvitationStatus;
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
        && typeof candidate.businessId === "string" && typeof candidate.createdAt === "string"
        && (candidate.bookingId === undefined || typeof candidate.bookingId === "string");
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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(-5000)));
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

export function listAllNotifications(): NotificationItem[] {
  return [...readAll()].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export interface AnnouncementInput {
  title: string;
  body: string;
  recipientUserIds: string[];
  createdAt?: string;
}

/** Admin-sent in-app announcement; one unread copy per recipient. */
export function publishAnnouncement(input: AnnouncementInput): NotificationItem[] {
  const createdAt = input.createdAt ?? new Date().toISOString();
  const items = readAll();
  const created: NotificationItem[] = [];
  for (const recipientUserId of input.recipientUserIds) {
    sequence += 1;
    const item: NotificationItem = {
      id: `notification-${Date.now()}-${sequence}`,
      kind: "announcement",
      recipientUserId,
      businessId: "",
      businessName: "",
      titleKey: "notifications.createdTitle",
      messageKey: "notifications.createdMessage",
      title: input.title,
      body: input.body,
      createdAt,
      read: false,
    };
    items.push(item);
    created.push(item);
  }
  if (created.length) writeAll(items);
  return created;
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

export function publishBusinessStatusNotification(input: BusinessStatusNotificationInput): void {
  if (!input.business.ownerId) return;
  const items = readAll();
  items.push({
    id: `notification-${Date.now()}-${++sequence}`,
    kind: "business.status_changed",
    recipientUserId: input.business.ownerId,
    businessId: input.business.id,
    businessName: input.business.name,
    businessStatus: input.status,
    reason: input.reason,
    titleKey: "notifications.businessStatusTitle",
    messageKey: "notifications.businessStatusMessage",
    createdAt: input.createdAt ?? new Date().toISOString(),
    read: false,
  });
  writeAll(items);
}

export function publishCategoryChangeRequested(input: {
  recipientUserIds: string[];
  business: BusinessDetail;
  fromCategory: string;
  toCategory: string;
  requestId: string;
  createdAt?: string;
}): void {
  const items = readAll();
  const createdAt = input.createdAt ?? new Date().toISOString();
  for (const recipientUserId of input.recipientUserIds) {
    sequence += 1;
    items.push({
      id: `notification-${Date.now()}-${sequence}`,
      kind: "business.category_change_requested",
      recipientUserId,
      businessId: input.business.id,
      businessName: input.business.name,
      titleKey: "notifications.categoryChangeTitle",
      messageKey: "notifications.categoryChangeMessage",
      fromCategory: input.fromCategory,
      toCategory: input.toCategory,
      categoryChangeRequestId: input.requestId,
      categoryChangeStatus: "pending",
      createdAt,
      read: false,
    });
  }
  if (input.recipientUserIds.length) writeAll(items);
}

export function updateCategoryChangeNotifications(
  requestId: string,
  status: "approved" | "rejected" | "replaced",
  reason?: string,
): void {
  const items = readAll();
  let found = false;
  const next = items.map((item) => {
    if (item.categoryChangeRequestId !== requestId) return item;
    found = true;
    return {
      ...item,
      categoryChangeStatus: status,
      ...(reason ? { reason } : {}),
      ...(status === "replaced" ? {} : { read: true }),
    };
  });
  if (found) writeAll(next);
}

export function publishStaffInvitationNotification(input: StaffInvitationNotificationInput): void {
  const invited = input.status === "invited";
  const items = readAll();
  items.push({
    id: `notification-${Date.now()}-${++sequence}`,
    kind: "staff.invitation",
    recipientUserId: input.recipientUserId,
    businessId: input.business.id,
    businessName: input.business.name,
    staffName: input.staff.name,
    invitationStatus: input.status,
    titleKey: invited ? "notifications.staffInvitationTitle" : "notifications.staffInvitationStatusTitle",
    messageKey: invited ? "notifications.staffInvitationMessage" : "notifications.staffInvitationStatusMessage",
    createdAt: input.createdAt ?? new Date().toISOString(),
    read: false,
  });
  writeAll(items);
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
  if (item.title && item.body) {
    return { title: item.title, description: item.body };
  }
  if (item.kind === "staff.invitation") {
    return {
      title: t(item.titleKey),
      description: t(item.messageKey, {
        business: item.businessName,
        staff: item.staffName ?? "",
        status: item.invitationStatus ? t(`manage.staffStatus.${item.invitationStatus}`) : "",
      }),
    };
  }
  const status = item.kind === "business.status_changed" && item.businessStatus
    ? t(`manage.status.${item.businessStatus}`)
    : item.status ? t(statusMessageKey(item.status)) : "";
  return {
    title: t(item.titleKey),
    description: t(item.messageKey, {
      business: item.businessName,
      status,
      reason: item.reason ?? "",
      from: item.fromCategory ?? "",
      to: item.toCategory ?? "",
    }),
  };
}

export function notificationChangeEvent(): string {
  return CHANGE_EVENT;
}
