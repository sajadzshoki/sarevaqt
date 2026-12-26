import {
  bookingItemsForServices,
  calculateSlots,
  refundForBooking,
} from "./booking";
import type {
  Booking,
  BookingSlot,
  BusinessDetail,
  CancellationPolicy,
  ModeBooking,
  Service,
} from "@/types/models";

export type BookingActor = "customer" | "business" | "staff";

/** Convert a date/time input to the same fixed-offset Tehran representation as slots. */
export function tehranDateTimeToIso(date: string, time: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) {
    throw new Error("booking:invalid_slot");
  }
  const value = `${date}T${time}:00+03:30`;
  if (Number.isNaN(new Date(value).getTime())) throw new Error("booking:invalid_slot");
  return value;
}

export interface BookingFactoryInput {
  id: string;
  business: BusinessDetail;
  services: readonly Service[];
  startsAt: string;
  staffId?: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  customerAvatarUrl?: string;
  source: "online" | "manual";
  serverTime: Date | string;
  bookings: readonly ModeBooking[];
  cancellationPolicy: CancellationPolicy;
  commissionRate: number;
}

/** The single slot/overlap check used by both online and manual creation. */
export function findAvailableBookingSlot({
  business,
  services,
  startsAt,
  staffId,
  serverTime,
  bookings,
}: Pick<BookingFactoryInput, "business" | "services" | "startsAt" | "staffId" | "serverTime" | "bookings">): BookingSlot | null {
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) return null;
  const slot = calculateSlots({
    business,
    services,
    date: start,
    staffId,
    serverTime,
    bookings,
  }).find((item) => new Date(item.startsAt).getTime() === start.getTime());
  return slot ?? null;
}

/**
 * Build the same immutable booking snapshot for online and phone/walk-in flows.
 * Payment status remains the existing rule: a positive aggregate deposit starts
 * in checkout; a zero deposit confirms immediately.
 */
export function createBookingRecord(input: BookingFactoryInput): Booking {
  const first = input.services[0];
  if (!first) throw new Error("booking:not_available");
  const slot = findAvailableBookingSlot(input);
  if (!slot) throw new Error("booking:slot_unavailable");
  const items = bookingItemsForServices(input.services);
  const depositAmount = items.reduce((total, item) => total + item.depositAmount, 0);
  const totalPrice = items.reduce((total, item) => total + item.servicePrice, 0);
  const totalDurationMinutes = items.reduce((total, item) => total + item.durationMinutes, 0);
  const balanceDueAtBusiness = items.reduce((total, item) => total + item.balanceDueAtBusiness, 0);
  return {
    id: input.id,
    businessId: input.business.id,
    customerId: input.customerId,
    customerName: input.customerName,
    customerPhone: input.customerPhone,
    customerAvatarUrl: input.customerAvatarUrl,
    serviceId: first.id,
    serviceIds: input.services.map((service) => service.id),
    items,
    staffId: input.staffId,
    startsAt: slot.startsAt,
    endsAt: slot.endsAt,
    status: depositAmount > 0 ? "checkout" : "confirmed",
    source: input.source,
    serviceName: first.name,
    businessName: input.business.name,
    businessCoverUrl: input.business.gallery.coverUrl,
    serviceSnapshot: { ...first },
    servicePrice: first.price ?? 0,
    totalDurationMinutes,
    totalPrice,
    depositAmount,
    paidTotal: 0,
    balanceDueAtBusiness,
    createdAt: new Date(input.serverTime).toISOString(),
    cancellationPolicy: { ...input.cancellationPolicy },
    commissionRate: input.commissionRate,
  };
}

/** Customers may cancel only while the appointment is still in the future. */
export function canCustomerCancel(booking: Booking, serverTime: Date | string): boolean {
  if (booking.status !== "confirmed" && booking.status !== "in_progress") return false;
  const start = new Date(booking.startsAt).getTime();
  const now = new Date(serverTime).getTime();
  return Number.isFinite(start) && Number.isFinite(now) && now < start;
}

/** Cancelled and completed appointments no longer have a venue payment remainder. */
export function showVenueBalance(booking: Pick<Booking, "status">): boolean {
  return booking.status !== "cancelled" && booking.status !== "completed";
}

/**
 * The existing refund rule defines the free window as the final
 * `freeWindowHours` before `startsAt`, so its end boundary is `startsAt`.
 * No-show is available strictly after that booking-specific boundary.
 */
export function canMarkNoShow(booking: Booking, serverTime: Date | string): boolean {
  if (booking.status !== "confirmed") return false;
  const freeWindowEnd = new Date(booking.startsAt).getTime();
  const now = new Date(serverTime).getTime();
  return Number.isFinite(freeWindowEnd) && Number.isFinite(now) && now > freeWindowEnd;
}

/** Apply a documented status transition and calculate its aggregate-deposit refund. */
export function applyBookingTransition(
  booking: Booking,
  next: Booking["status"],
  actor: BookingActor,
  serverTime: Date | string,
): Booking {
  if (next === "cancelled") {
    if (
      (booking.status !== "confirmed" && booking.status !== "in_progress")
      || (actor === "customer" && !canCustomerCancel(booking, serverTime))
    ) {
      throw new Error("booking:not_cancellable");
    }
    return {
      ...booking,
      status: "cancelled",
      cancelledBy: actor,
      refundedAmount: refundForBooking(booking, actor, serverTime, "cancelled"),
    };
  }
  if (next === "no_show") {
    if (actor === "customer" || !canMarkNoShow(booking, serverTime)) {
      throw new Error("booking:no_show_unavailable");
    }
    return {
      ...booking,
      status: "no_show",
      refundedAmount: refundForBooking(booking, actor, serverTime, "no_show"),
    };
  }
  if (actor === "customer") throw new Error("booking:invalid_transition");
  if (booking.status === "confirmed" && next === "in_progress") return { ...booking, status: next };
  if (booking.status === "in_progress" && next === "completed") return { ...booking, status: next };
  throw new Error("booking:invalid_transition");
}
