import { tehranDayKey } from "@/lib/booking";
import type { Booking } from "@/types/models";

export type AppointmentDatePreset = "all" | "today" | "upcoming" | "past";

export interface AppointmentFilterValues {
  preset: AppointmentDatePreset;
  /** Tehran calendar day as YYYY-MM-DD, or null for no exact-day filter. */
  dayKey: string | null;
  categoryId: string | null;
}

/** Pure date/category filtering for My appointments; input order is preserved. */
export function filterAppointments(
  bookings: readonly Booking[],
  filters: AppointmentFilterValues,
  categoryIdByBusiness: ReadonlyMap<string, string | undefined>,
  now: Date,
): Booking[] {
  const todayKey = tehranDayKey(now);
  const nowTime = now.getTime();
  return bookings.filter((booking) => {
    if (filters.categoryId && categoryIdByBusiness.get(booking.businessId) !== filters.categoryId) return false;
    if (filters.dayKey && tehranDayKey(booking.startsAt) !== filters.dayKey) return false;
    switch (filters.preset) {
      case "today": return tehranDayKey(booking.startsAt) === todayKey;
      case "upcoming": return Date.parse(booking.startsAt) >= nowTime;
      case "past": return Date.parse(booking.startsAt) < nowTime;
      default: return true;
    }
  });
}
