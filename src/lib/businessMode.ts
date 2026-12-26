import type { BusinessDetail, BusinessModeStatus, ModeBooking } from "@/types/models";
import { isBusinessVisible } from "@/lib/businessStatus";

/** Future bookings use endTime, not startTime, and include manual bookings (D31). */
export function futureModeBookings(
  bookings: readonly ModeBooking[],
  serverTime: Date | string,
): ModeBooking[] {
  const timestamp = serverTime instanceof Date ? serverTime.getTime() : new Date(serverTime).getTime();
  return bookings.filter((booking) => {
    if (booking.status !== "confirmed" && booking.status !== "in_progress") return false;
    const end = new Date(booking.endsAt).getTime();
    return !Number.isNaN(end) && end > timestamp;
  });
}

/** Mode-dependent entry and exit guards; no price/payment requirement is added. */
export function getBusinessModeStatus(
  detail: BusinessDetail,
  serverTime: Date | string,
): BusinessModeStatus {
  const hasQualifiedService = detail.services.some(
    (service) => service.active === true && (service.durationMinutes ?? 0) > 0,
  );
  const hasWorkingSchedule = (detail.scheduleRules ?? []).some(
    (rule) => rule.active && rule.startMinute < rule.endMinute,
  );
  const futureBookings = futureModeBookings(detail.bookings ?? [], serverTime).length;
  return {
    businessId: detail.id,
    mode: detail.mode ?? "booking",
    hasQualifiedService,
    hasWorkingSchedule,
    futureBookings,
    canSwitchToBooking: isBusinessVisible(detail) && hasQualifiedService && hasWorkingSchedule,
    canSwitchToShowcase: futureBookings === 0,
  };
}
