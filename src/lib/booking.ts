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
  ScheduleRule,
  ScheduleBreak,
} from "@/types/models";
import { addDays, tehranDay, toTehranNoon } from "./jalali";
import { isActiveStaffMember } from "./businessAccess";

const SLOT_STEP_MINUTES = 30;
export const DEFAULT_PAYMENT_HOLD_MINUTES = 10;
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
    (staff) => isActiveStaffMember(staff) && staffCanProvideServices(staff, services),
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

/** Commission on an explicit retained amount, used by the coupon refund rules (D138). */
export function commissionForAmount(amount: number, commissionRate: number): number {
  return Math.round((Math.max(0, amount) * Math.max(0, commissionRate)) / 100);
}

/**
 * The deposit the customer actually paid online: the full deposit minus any
 * referral discount. Coupon bookings keep `depositAmount` at the full deposit
 * (the business-share and venue-remainder basis), so refunds and the cash
 * received use this separate amount (D138).
 */
export function paidDepositAmount(booking: Pick<Booking, "depositAmount" | "referralDiscountAmount">): number {
  return Math.max(0, booking.depositAmount - Math.max(0, booking.referralDiscountAmount ?? 0));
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

function weekdayFor(day: Date): number {
  return (day.getUTCDay() + 1) % 7;
}

function validMinute(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 1440;
}

function validRule(rule: ScheduleRule): boolean {
  return Number.isInteger(rule.weekday) && rule.weekday >= 0 && rule.weekday <= 6
    && validMinute(rule.startMinute) && validMinute(rule.endMinute)
    && rule.startMinute < rule.endMinute;
}

function intervalsOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

/** Validate active breaks against active working windows using half-open intervals. */
export function scheduleBreaksAreValid(
  breaks: readonly ScheduleBreak[],
  rules: readonly ScheduleRule[],
): boolean {
  const activeRules = rules.filter((rule) => rule.active && validRule(rule));
  const activeBreaks = breaks.filter((item) => item.active);
  for (let index = 0; index < activeBreaks.length; index += 1) {
    const item = activeBreaks[index]!;
    if (!Number.isInteger(item.weekday) || item.weekday < 0 || item.weekday > 6
      || !validMinute(item.startMinute) || !validMinute(item.endMinute)
      || item.startMinute >= item.endMinute) return false;
    const contained = activeRules.some((rule) => rule.weekday === item.weekday
      && rule.startMinute <= item.startMinute && item.endMinute <= rule.endMinute);
    if (!contained) return false;
    const overlapsEarlier = activeBreaks.slice(0, index).some((other) => other.weekday === item.weekday
      && intervalsOverlap(item.startMinute, item.endMinute, other.startMinute, other.endMinute));
    if (overlapsEarlier) return false;
  }
  return true;
}

export function tehranDayKey(date: Date | string): string {
  return tehranDay(new Date(date)).toISOString().slice(0, 10);
}

export function dateFromTehranDayKey(key: string): Date {
  return toTehranNoon(new Date(`${key}T00:00:00Z`));
}

interface ResourceSchedule {
  staffId?: string;
  rules: ScheduleRule[];
  breaks: ScheduleBreak[];
}

function businessRules(business: BusinessDetail): ScheduleRule[] {
  return (business.scheduleRules ?? []).filter((rule) => !rule.staffId);
}

function scheduleForStaff(business: BusinessDetail, staff: Staff): ResourceSchedule {
  const legacyRules = (business.scheduleRules ?? []).filter((rule) => rule.staffId === staff.id);
  if (staff.scheduleRules !== undefined || legacyRules.length > 0) {
    return {
      staffId: staff.id,
      rules: staff.scheduleRules ?? legacyRules,
      breaks: staff.breaks ?? [],
    };
  }
  return { staffId: staff.id, rules: businessRules(business), breaks: business.breaks ?? [] };
}

/** Resolve independent staff resources; business hours are never added to a defined staff schedule. */
function resourcesForSelection(
  business: BusinessDetail,
  services: readonly Service[],
  staffId?: string,
): ResourceSchedule[] {
  if (staffId) {
    const staff = (business.staff ?? []).find((item) => item.id === staffId && isActiveStaffMember(item));
    if (!staff || !staffCanProvideServices(staff, services)) return [];
    return [scheduleForStaff(business, staff)];
  }
  const staff = business.staff ?? [];
  if (staff.length > 0) {
    return capableStaffForServices(business, services).map((member) => scheduleForStaff(business, member));
  }
  return [{ rules: businessRules(business), breaks: business.breaks ?? [] }];
}

function resourceHasWorkingWindow(resource: ResourceSchedule, weekday: number): boolean {
  return resource.rules.some((rule) => rule.active && validRule(rule) && rule.weekday === weekday);
}

/** True when no capable resource has a continuous free working block large enough for the services. */
export function serviceExceedsEveryWorkingBlock(
  business: BusinessDetail,
  services: readonly Service[],
): boolean {
  const duration = services.reduce((total, item) => total + (item.durationMinutes ?? 0), 0);
  if (!Number.isFinite(duration) || duration <= 0) return false;
  const resources = resourcesForSelection(business, services);
  // No capable resource is a staffing problem, not an oversized-duration warning.
  if (resources.length === 0) return false;
  return !resources.some((resource) => {
    if (!scheduleBreaksAreValid(resource.breaks, resource.rules)) return false;
    return resource.rules.some((rule) => {
      if (!rule.active || !validRule(rule)) return false;
      const breaks = resource.breaks
        .filter((item) => item.active && item.weekday === rule.weekday
          && item.startMinute >= rule.startMinute && item.endMinute <= rule.endMinute)
        .sort((a, b) => a.startMinute - b.startMinute);
      let cursor = rule.startMinute;
      for (const item of breaks) {
        if (item.startMinute - cursor >= duration) return true;
        cursor = Math.max(cursor, item.endMinute);
      }
      return rule.endMinute - cursor >= duration;
    });
  });
}

function checkoutIsHeld(booking: ModeBooking, now: number, holdMinutes: number): boolean {
  if (booking.status !== "checkout") return false;
  const explicitExpiry = booking.paymentExpiresAt ? new Date(booking.paymentExpiresAt).getTime() : Number.NaN;
  if (Number.isFinite(explicitExpiry)) return now < explicitExpiry;
  const created = booking.createdAt ? new Date(booking.createdAt).getTime() : Number.NaN;
  if (Number.isFinite(created)) return now < created + Math.max(0, holdMinutes) * 60_000;
  // Conservative compatibility for old checkout rows without a timestamp.
  return true;
}

function bookingIsActive(booking: ModeBooking, now: number, holdMinutes: number): boolean {
  if (booking.status === "cancelled" || booking.status === "no_show") return false;
  if (booking.status === "checkout") return checkoutIsHeld(booking, now, holdMinutes);
  return true;
}

function bookingConflicts(
  booking: ModeBooking,
  resource: ResourceSchedule,
  start: number,
  end: number,
  now: number,
  holdMinutes: number,
  ignoreBookingId?: string,
): boolean {
  if (booking.id === ignoreBookingId || !bookingIsActive(booking, now, holdMinutes)) return false;
  const existingStart = new Date(booking.startsAt).getTime();
  const existingEnd = new Date(booking.endsAt).getTime();
  if (!Number.isFinite(existingStart) || !Number.isFinite(existingEnd)
    || !intervalsOverlap(start, end, existingStart, existingEnd)) return false;
  if (resource.staffId) return !booking.staffId || booking.staffId === resource.staffId;
  return true;
}

interface Candidate {
  resource: ResourceSchedule;
  startMinute: number;
  startsAt: string;
  start: number;
  end: number;
  breakBlocked: boolean;
}

interface DayCalculation {
  slots: BookingSlot[];
  takenSlots: BookingSlot[];
  working: boolean;
}

function calculateDay({
  business,
  services,
  date,
  staffId,
  serverTime,
  bookings,
  paymentHoldMinutes,
  ignoreBookingId,
}: {
  business: BusinessDetail;
  services: readonly Service[];
  date: Date | string;
  staffId?: string;
  serverTime: Date | string;
  bookings: readonly ModeBooking[];
  paymentHoldMinutes: number;
  ignoreBookingId?: string;
}): DayCalculation {
  const empty = { slots: [], takenSlots: [], working: false };
  if ((business.mode ?? "booking") === "showcase" || services.length === 0
    || services.some((item) => !isBookableService(item))
    || new Set(services.map((item) => item.id)).size !== services.length) return empty;
  const duration = services.reduce((total, item) => total + (item.durationMinutes ?? 0), 0);
  if (!Number.isFinite(duration) || duration <= 0) return empty;
  const parsedDate = new Date(date);
  const now = new Date(serverTime).getTime();
  if (Number.isNaN(parsedDate.getTime()) || !Number.isFinite(now)) return empty;
  const day = tehranDay(parsedDate);
  const weekday = weekdayFor(day);
  const resources = resourcesForSelection(business, services, staffId);
  if (resources.length === 0) return empty;
  const working = resources.some((resource) => resourceHasWorkingWindow(resource, weekday));
  const candidates = new Map<number, Candidate[]>();
  for (const resource of resources) {
    if (!scheduleBreaksAreValid(resource.breaks, resource.rules)) continue;
    for (const rule of resource.rules) {
      if (!rule.active || !validRule(rule) || rule.weekday !== weekday) continue;
      for (let startMinute = rule.startMinute; startMinute + duration <= rule.endMinute; startMinute += SLOT_STEP_MINUTES) {
        const startsAt = isoAt(day, startMinute);
        const start = new Date(startsAt).getTime();
        if (!Number.isFinite(start) || start <= now) continue;
        const end = start + duration * 60_000;
        const endMinute = startMinute + duration;
        const breakBlocked = resource.breaks.some((item) => item.active && item.weekday === weekday
          && intervalsOverlap(startMinute, endMinute, item.startMinute, item.endMinute));
        const candidate = { resource, startMinute, startsAt, start, end, breakBlocked };
        const list = candidates.get(start) ?? [];
        list.push(candidate);
        candidates.set(start, list);
      }
    }
  }
  const slots = new Map<number, BookingSlot>();
  const takenSlots = new Map<number, BookingSlot>();
  for (const [start, list] of candidates) {
    const free = list.filter((candidate) => !candidate.breakBlocked && !bookings.some((booking) =>
      (!booking.businessId || booking.businessId === business.id)
      && bookingConflicts(booking, candidate.resource, candidate.start, candidate.end, now, paymentHoldMinutes, ignoreBookingId)));
    if (free.length > 0) {
      const selected = free[0]!;
      const id = `${selected.startsAt}:${selected.resource.staffId ?? "business"}`;
      slots.set(start, {
        id,
        startsAt: selected.startsAt,
        endsAt: isoFromTimestamp(selected.end),
        staffId: selected.resource.staffId,
      });
      continue;
    }
    // A break-only cell is hidden. A visible occupied cell requires a non-break booking conflict.
    const visibleConflict = list.some((candidate) => !candidate.breakBlocked && bookings.some((booking) =>
      (!booking.businessId || booking.businessId === business.id)
      && bookingConflicts(booking, candidate.resource, candidate.start, candidate.end, now, paymentHoldMinutes, ignoreBookingId)));
    if (visibleConflict) {
      const first = list[0]!;
      takenSlots.set(start, {
        id: `${first.startsAt}:taken`,
        startsAt: first.startsAt,
        endsAt: isoFromTimestamp(first.end),
        staffId: staffId,
      });
    }
  }
  const byStart = (a: BookingSlot, b: BookingSlot) =>
    new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
  return {
    slots: [...slots.values()].sort(byStart),
    takenSlots: [...takenSlots.values()].sort(byStart),
    working,
  };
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
  paymentHoldMinutes = DEFAULT_PAYMENT_HOLD_MINUTES,
  ignoreBookingId,
}: {
  business: BusinessDetail;
  service?: Service;
  services?: readonly Service[];
  date: Date | string;
  staffId?: string;
  serverTime: Date | string;
  bookings?: readonly ModeBooking[];
  paymentHoldMinutes?: number;
  ignoreBookingId?: string;
}): BookingSlot[] {
  const selectedServices = services ?? (service ? [service] : []);
  return calculateDay({
    business,
    services: selectedServices,
    date,
    staffId,
    serverTime,
    bookings,
    paymentHoldMinutes,
    ignoreBookingId,
  }).slots;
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
  paymentHoldMinutes = DEFAULT_PAYMENT_HOLD_MINUTES,
}: {
  business: BusinessDetail;
  services: readonly Service[];
  staffId?: string;
  serverTime: Date | string;
  bookings?: readonly ModeBooking[];
  requestedDate?: string;
  paymentHoldMinutes?: number;
}): BookingAvailability {
  const now = new Date(serverTime);
  const horizonDays = bookingHorizonDays(business);
  if (Number.isNaN(now.getTime())) {
    return { serverTime: "", horizonDays, date: null, days: [], slots: [], takenSlots: [] };
  }
  const today = tehranDay(now);
  const dayKeys = Array.from({ length: horizonDays }, (_, index) =>
    addDays(today, index).toISOString().slice(0, 10),
  );
  const slotsByDate = new Map<string, BookingSlot[]>();
  const takenByDate = new Map<string, BookingSlot[]>();
  const days: BookingDay[] = dayKeys.map((key) => {
    const result = calculateDay({
      business,
      services,
      date: dateFromTehranDayKey(key),
      staffId,
      serverTime: now,
      bookings,
      paymentHoldMinutes,
    });
    slotsByDate.set(key, result.slots);
    takenByDate.set(key, result.takenSlots);
    return {
      date: key,
      available: result.slots.length > 0,
      reason: result.slots.length > 0 ? undefined : result.working ? "full" : "closed",
      slotCount: result.slots.length,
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
    takenSlots: date ? takenByDate.get(date) ?? [] : [],
  };
}

/**
 * Refund only the aggregate deposit, using the policy snapshot stored on the
 * booking. Coupon bookings refund from the amount actually paid (D138);
 * ordinary bookings are unchanged.
 */
export function refundForBooking(
  booking: Booking,
  by: "customer" | "business" | "staff",
  serverTime: Date | string,
  status: "cancelled" | "no_show" = "cancelled",
): number {
  const deposit = paidDepositAmount(booking);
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
