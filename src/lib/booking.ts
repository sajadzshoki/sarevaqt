import type {
  Booking,
  BookingAvailability,
  BookingDay,
  BookingItem,
  BookingSlot,
  BusinessDetail,
  CancellationPolicy,
  ModeBooking,
  PlatformPolicy,
  Service,
  Staff,
} from "@/types/models";
import { addDays, tehranDay, toTehranNoon } from "./jalali";

const SLOT_STEP_MINUTES = 30;
const DEFAULT_BOOKING_HORIZON_DAYS = 30;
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

export function isBookableService(service: Service): boolean {
  return service.active !== false && (service.durationMinutes ?? 0) > 0 && service.price != null;
}

/** A legacy staff member without serviceIds can serve every business service. */
export function staffCanProvideServices(staff: Staff, services: readonly Service[]): boolean {
  const serviceIds = staff.serviceIds;
  return !serviceIds?.length || services.every((service) => serviceIds.includes(service.id));
}

export function capableStaffForServices(
  business: BusinessDetail,
  services: readonly Service[],
): Staff[] {
  return (business.staff ?? []).filter(
    (staff) => staff.active && staffCanProvideServices(staff, services),
  );
}

/** Build immutable item snapshots in the customer's selection order. */
export function bookingItemsForServices(services: readonly Service[]): BookingItem[] {
  return services.map((service) => ({
    serviceId: service.id,
    serviceName: service.name,
    serviceSnapshot: { ...service },
    durationMinutes: service.durationMinutes ?? 0,
    servicePrice: service.price ?? 0,
    depositAmount: depositForService(service),
    balanceDueAtBusiness: balanceForService(service),
  }));
}

/** Read both new multi-service records and older single-service saved records. */
export function bookingItems(booking: Booking): BookingItem[] {
  if (booking.items?.length) return booking.items;
  if (!booking.serviceSnapshot) return [];
  return [{
    serviceId: booking.serviceId ?? booking.serviceSnapshot.id,
    serviceName: booking.serviceName,
    serviceSnapshot: booking.serviceSnapshot,
    durationMinutes: booking.serviceSnapshot.durationMinutes ?? 0,
    servicePrice: booking.servicePrice ?? booking.serviceSnapshot.price ?? 0,
    depositAmount: booking.depositAmount,
    balanceDueAtBusiness: booking.balanceDueAtBusiness,
  }];
}

export function bookingServiceIds(booking: Booking): string[] {
  return booking.serviceIds?.length ? booking.serviceIds : bookingItems(booking).map((item) => item.serviceId);
}

export function bookingDurationMinutes(booking: Booking): number {
  return booking.totalDurationMinutes ?? bookingItems(booking).reduce((total, item) => total + item.durationMinutes, 0);
}

/** Future finance code can use this without recalculating from individual items. */
export function commissionForBooking(booking: Booking, refundedAmount = 0): number {
  const retainedDeposit = Math.max(0, booking.depositAmount - Math.max(0, refundedAmount));
  return Math.round((retainedDeposit * booking.commissionRate) / 100);
}

/** Resolve the rate for a new booking without changing rates on existing bookings. */
export function commissionRateForBusiness(business: BusinessDetail, policy: PlatformPolicy): number {
  return business.commissionRateOverride ?? policy.commissionRateDefault;
}

/** Resolve cancellation rules for a new booking without changing existing snapshots. */
export function cancellationPolicyForBusiness(
  business: Pick<BusinessDetail, "cancellationPolicy">,
  policy: PlatformPolicy,
): CancellationPolicy {
  return business.cancellationPolicy ?? {
    freeWindowHours: policy.cancellationFreeHours,
    depositRefundPercent: policy.depositRefundPercent,
    noShowRefundPercent: policy.noShowRefundPercent,
  };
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

function weekdayFor(day: Date): number {
  return (day.getUTCDay() + 1) % 7;
}

function hasWorkingWindow(
  business: BusinessDetail,
  day: Date,
  staffId?: string,
): boolean {
  const weekday = weekdayFor(day);
  return (business.scheduleRules ?? []).some((rule) => {
    if (!rule.active || rule.weekday !== weekday || rule.startMinute >= rule.endMinute) return false;
    if (staffId && rule.staffId && rule.staffId !== staffId) return false;
    if (!staffId && rule.staffId) return false;
    return true;
  });
}

export function tehranDayKey(date: Date | string): string {
  return tehranDay(new Date(date)).toISOString().slice(0, 10);
}

export function dateFromTehranDayKey(key: string): Date {
  return toTehranNoon(new Date(`${key}T00:00:00Z`));
}

/**
 * Schedule-driven slots for one service (legacy) or an ordered consecutive service sequence.
 * The complete sequence must fit in one working window and have no resource conflict.
 */
export function calculateSlots({
  business,
  service,
  services,
  date,
  staffId,
  serverTime,
  bookings = [],
}: {
  business: BusinessDetail;
  service?: Service;
  services?: readonly Service[];
  date: Date | string;
  staffId?: string;
  serverTime: Date | string;
  bookings?: readonly ModeBooking[];
}): BookingSlot[] {
  if ((business.mode ?? "booking") === "showcase") return [];
  const selectedServices = services ?? (service ? [service] : []);
  if (
    selectedServices.length === 0
    || selectedServices.some((item) => !isBookableService(item))
    || new Set(selectedServices.map((item) => item.id)).size !== selectedServices.length
  ) return [];

  if (staffId) {
    const staff = business.staff?.find((item) => item.id === staffId && item.active);
    if (!staff || !staffCanProvideServices(staff, selectedServices)) return [];
  } else if ((business.staff?.length ?? 0) > 0 && capableStaffForServices(business, selectedServices).length === 0) {
    return [];
  }

  const duration = selectedServices.reduce((total, item) => total + (item.durationMinutes ?? 0), 0);
  if (duration <= 0) return [];
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return [];
  const day = tehranDay(parsedDate);
  const weekday = weekdayFor(day);
  const now = new Date(serverTime).getTime();
  if (Number.isNaN(now)) return [];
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

export function bookingHorizonDays(business: BusinessDetail): number {
  const value = business.bookingHorizonDays;
  return typeof value === "number" && Number.isFinite(value) && value >= 1
    ? Math.floor(value)
    : DEFAULT_BOOKING_HORIZON_DAYS;
}

/**
 * Calculate the complete horizon in one typed payload. `requestedDate` is retained when it is
 * inside the horizon (so a stale slot can be cleared); otherwise the first available day wins.
 */
export function calculateAvailability({
  business,
  services,
  staffId,
  serverTime,
  bookings = [],
  requestedDate,
}: {
  business: BusinessDetail;
  services: readonly Service[];
  staffId?: string;
  serverTime: Date | string;
  bookings?: readonly ModeBooking[];
  requestedDate?: string;
}): BookingAvailability {
  const now = new Date(serverTime);
  const horizonDays = bookingHorizonDays(business);
  if (Number.isNaN(now.getTime())) {
    return { serverTime: "", horizonDays, date: null, days: [], slots: [] };
  }
  const today = tehranDay(now);
  const dayKeys = Array.from({ length: horizonDays }, (_, index) =>
    addDays(today, index).toISOString().slice(0, 10),
  );
  const slotsByDate = new Map<string, BookingSlot[]>();
  const days: BookingDay[] = dayKeys.map((key) => {
    const day = dateFromTehranDayKey(key);
    const slots = calculateSlots({
      business,
      services,
      date: day,
      staffId,
      serverTime: now,
      bookings,
    });
    slotsByDate.set(key, slots);
    const working = hasWorkingWindow(business, day, staffId);
    return {
      date: key,
      available: slots.length > 0,
      reason: slots.length > 0 ? undefined : working ? "full" : "closed",
      slotCount: slots.length,
    };
  });
  const requested = requestedDate ? new Date(requestedDate) : null;
  const requestedKey = requested && !Number.isNaN(requested.getTime()) ? tehranDayKey(requested) : null;
  const requestedInHorizon = requestedKey != null && dayKeys.includes(requestedKey);
  const date = requestedInHorizon
    ? requestedKey
    : days.find((day) => day.available)?.date ?? null;
  return {
    serverTime: now.toISOString(),
    horizonDays,
    date,
    days,
    slots: date ? slotsByDate.get(date) ?? [] : [],
  };
}

/** Refund only the aggregate deposit, using the policy snapshot stored on the booking. */
export function refundForBooking(
  booking: Booking,
  by: "customer" | "business" | "staff",
  serverTime: Date | string,
  status: "cancelled" | "no_show" = "cancelled",
): number {
  const deposit = Math.max(0, booking.depositAmount);
  if (deposit === 0) return 0;
  const policy: CancellationPolicy = booking.cancellationPolicy;
  if (status === "no_show") {
    return Math.min(deposit, Math.max(0, Math.round((deposit * policy.noShowRefundPercent) / 100)));
  }
  if (by === "business") return deposit;
  const start = new Date(booking.startsAt).getTime();
  const now = new Date(serverTime).getTime();
  const withinFreeWindow = now <= start && start - now <= policy.freeWindowHours * 3_600_000;
  const percent = withinFreeWindow ? 100 : policy.depositRefundPercent;
  return Math.min(deposit, Math.max(0, Math.round((deposit * percent) / 100)));
}
