import type {
  Booking,
  BookingSlot,
  BusinessDetail,
  CancellationPolicy,
  ModeBooking,
  Service,
} from "@/types/models";
import { tehranDay } from "./jalali";

const SLOT_STEP_MINUTES = 30;
const TEHRAN_OFFSET = "+03:30";
const tehranIsoParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function isoFromTimestamp(timestamp: number): string {
  const parts = tehranIsoParts.formatToParts(new Date(timestamp));
  const value = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}T${value("hour")}:${value("minute")}:${value("second")}${TEHRAN_OFFSET}`;
}

/** Integer Toman deposit; invalid or excessive values are capped at the service price. */
export function depositForService(service: Service): number {
  const price = service.price ?? 0;
  if (service.paymentMode !== "deposit" || price <= 0) return 0;
  const value = Math.max(0, service.depositValue ?? 0);
  const amount = service.depositKind === "percent" ? Math.round((price * value) / 100) : value;
  return Math.min(price, Math.max(0, Math.round(amount)));
}

export function balanceForService(service: Service): number {
  return Math.max(0, (service.price ?? 0) - depositForService(service));
}

export interface DepositLimits {
  depositMinPercent: number;
  depositMaxPercent: number;
  depositMinFixed: number;
  depositMaxFixed: number;
}

/** Validate admin limits and the service-price ceiling before creating a booking. */
export function validateDepositConfiguration(service: Service, limits: DepositLimits): boolean {
  if (service.paymentMode !== "deposit") return true;
  const value = service.depositValue;
  const price = service.price ?? 0;
  if (value == null || value < 0) return false;
  if (service.depositKind === "percent") {
    return value >= limits.depositMinPercent && value <= limits.depositMaxPercent && value <= 100;
  }
  return value >= limits.depositMinFixed && value <= limits.depositMaxFixed && value <= price;
}

function isoAt(day: Date, minute: number): string {
  const hours = Math.floor(minute / 60).toString().padStart(2, "0");
  const minutes = (minute % 60).toString().padStart(2, "0");
  const timestamp = new Date(`${day.toISOString().slice(0, 10)}T${hours}:${minutes}:00${TEHRAN_OFFSET}`).getTime();
  return isoFromTimestamp(timestamp);
}

function overlaps(start: number, end: number, booking: ModeBooking): boolean {
  const existingStart = new Date(booking.startsAt).getTime();
  const existingEnd = new Date(booking.endsAt).getTime();
  return existingStart < end && start < existingEnd;
}

/** Schedule-driven slots; weekdays use the product convention 0=Saturday. */
export function calculateSlots({
  business,
  service,
  date,
  staffId,
  serverTime,
  bookings = [],
}: {
  business: BusinessDetail;
  service: Service;
  date: Date | string;
  staffId?: string;
  serverTime: Date | string;
  bookings?: readonly ModeBooking[];
}): BookingSlot[] {
  if ((business.mode ?? "booking") === "showcase") return [];
  const duration = service.durationMinutes ?? 0;
  if (duration <= 0 || service.price == null) return [];
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return [];
  const day = tehranDay(parsedDate);
  const weekday = (day.getUTCDay() + 1) % 7;
  const now = new Date(serverTime).getTime();
  const activeBookings = bookings.filter((booking) =>
    (!booking.businessId || booking.businessId === business.id)
    && booking.status !== "cancelled"
    && booking.status !== "no_show"
    && booking.status !== "checkout",
  );
  const slots = new Map<string, BookingSlot>();
  for (const rule of business.scheduleRules ?? []) {
    if (!rule.active || rule.weekday !== weekday || rule.startMinute >= rule.endMinute) continue;
    if (staffId && rule.staffId && rule.staffId !== staffId) continue;
    if (!staffId && rule.staffId) continue;
    for (let startMinute = rule.startMinute; startMinute + duration <= rule.endMinute; startMinute += SLOT_STEP_MINUTES) {
      const startsAt = isoAt(day, startMinute);
      const start = new Date(startsAt).getTime();
      const end = start + duration * 60_000;
      if (start <= now) continue;
      const conflict = activeBookings.some((booking) => {
        if (staffId) return (booking.staffId === staffId || !booking.staffId) && overlaps(start, end, booking);
        return overlaps(start, end, booking);
      });
      if (conflict) continue;
      const id = `${startsAt}:${staffId ?? "business"}`;
      slots.set(id, { id, startsAt, endsAt: isoFromTimestamp(end), staffId });
    }
  }
  return [...slots.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

/** Refund only the deposit, using the policy snapshot stored on the booking. */
export function refundForBooking(
  booking: Booking,
  by: "customer" | "business" | "staff",
  serverTime: Date | string,
  status: "cancelled" | "no_show" = "cancelled",
): number {
  const deposit = Math.max(0, booking.depositAmount);
  if (deposit === 0) return 0;
  if (by === "business") return deposit;
  const policy: CancellationPolicy = booking.cancellationPolicy;
  if (status === "no_show") {
    return Math.min(deposit, Math.max(0, Math.round((deposit * policy.noShowRefundPercent) / 100)));
  }
  const start = new Date(booking.startsAt).getTime();
  const now = new Date(serverTime).getTime();
  const withinFreeWindow = now <= start && start - now <= policy.freeWindowHours * 3_600_000;
  const percent = withinFreeWindow ? 100 : policy.depositRefundPercent;
  return Math.min(deposit, Math.max(0, Math.round((deposit * percent) / 100)));
}
