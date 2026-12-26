import type { StatusTone } from "@/components/base/StatusBadge";
import { t, type MessageKey } from "@/i18n";
import type { Booking, BookingStatus } from "@/types/models";

const statusMessages: Record<BookingStatus, MessageKey> = {
  checkout: "appointments.status.checkout",
  confirmed: "appointments.status.confirmed",
  in_progress: "appointments.status.inProgress",
  completed: "appointments.status.completed",
  cancelled: "appointments.status.cancelled",
  no_show: "appointments.status.noShow",
};

export function bookingStatusLabel(status: BookingStatus): string {
  return t(statusMessages[status]);
}

export function bookingStatusTone(status: BookingStatus): StatusTone {
  if (status === "cancelled" || status === "no_show") return "danger";
  if (status === "completed" || status === "in_progress") return "success";
  return "info";
}

export function bookingCustomerName(booking: Booking): string {
  return booking.customerName ?? booking.customerId ?? booking.id;
}
