import policyJson from "@/mocks/policy.json";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings, readPaymentOutcome, readPayments, writeBookings, writePayments } from "@/mocks/bookingStore";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { readJson } from "@/mocks/store";
import {
  bookingHorizonDays,
  bookingItemsForServices,
  calculateAvailability,
  calculateSlots,
  capableStaffForServices,
  isBookableService,
  refundForBooking,
  staffCanProvideServices,
  validateDepositConfiguration,
} from "@/lib/booking";
import type { Booking, BusinessDetail, Payment, Session, Service } from "@/types/models";
import type { BookingService, CreateBookingInput, SlotRequest } from "../types";
import { guestSession } from "../session/defaults";

const policy = policyJson;

function context(
  businessId: string,
  serviceIds: readonly string[],
): { business: BusinessDetail; services: Service[] } | null {
  if (serviceIds.length === 0 || new Set(serviceIds).size !== serviceIds.length) return null;
  const detail = findBusinessDetail(businessId);
  if (!detail) return null;
  const business = { ...detail, mode: readBusinessMode(detail.id, detail.mode ?? "booking") };
  const services: Service[] = [];
  for (const serviceId of serviceIds) {
    const service = business.services.find((item) => item.id === serviceId && item.active !== false);
    if (!service) return null;
    services.push(service);
  }
  return { business, services };
}

function currentSession(): Session {
  return readJson<Session>("session", guestSession());
}

function assertScenario(): void {
  if (readScenario() === "error") throw new Error("scenario: error");
}

function emptyAvailability(business?: BusinessDetail) {
  return {
    serverTime: scenarioNow().toISOString(),
    horizonDays: business ? bookingHorizonDays(business) : 30,
    date: null,
    days: [],
    slots: [],
  };
}

export const mockBookingService: BookingService = {
  async getSlots(request: SlotRequest) {
    assertScenario();
    await scenarioDelay();
    if (readScenario() === "empty") return [];
    const value = context(request.businessId, [request.serviceId]);
    if (!value) return [];
    if (request.staffId && !value.business.staff?.some((staff) => staff.id === request.staffId && staff.active)) return [];
    const bookings = [...(value.business.bookings ?? []), ...readBookings()];
    return calculateSlots({
      business: value.business,
      services: value.services,
      date: request.date,
      staffId: request.staffId,
      serverTime: scenarioNow(),
      bookings,
    });
  },

  async getAvailability(request) {
    assertScenario();
    await scenarioDelay();
    const value = context(request.businessId, request.serviceIds);
    if (!value || readScenario() === "empty") return emptyAvailability(value?.business);
    return calculateAvailability({
      business: value.business,
      services: value.services,
      staffId: request.staffId,
      requestedDate: request.date,
      serverTime: scenarioNow(),
      bookings: [...(value.business.bookings ?? []), ...readBookings()],
    });
  },

  async create(input: CreateBookingInput) {
    assertScenario();
    await scenarioDelay();
    const session = currentSession();
    if (!session.userId) throw new Error("booking:authentication_required");
    const serviceIds = input.serviceIds.length > 0
      ? input.serviceIds
      : input.serviceId ? [input.serviceId] : [];
    const value = context(input.businessId, serviceIds);
    if (!value || (value.business.mode ?? "booking") === "showcase") throw new Error("booking:not_available");
    const { business, services } = value;
    if (services.some((service) => !isBookableService(service))) throw new Error("booking:not_available");
    if (services.some((service) => !validateDepositConfiguration(service, policy))) {
      throw new Error("booking:invalid_deposit");
    }
    if (input.staffId) {
      const staff = business.staff?.find((item) => item.id === input.staffId && item.active);
      if (!staff || !staffCanProvideServices(staff, services)) throw new Error("booking:invalid_staff");
    } else if ((business.staff?.length ?? 0) > 0 && capableStaffForServices(business, services).length === 0) {
      throw new Error("booking:invalid_staff");
    }
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) throw new Error("booking:invalid_slot");
    const bookings = [...readBookings()];
    const slots = calculateSlots({
      business,
      services,
      date: startsAt,
      staffId: input.staffId,
      serverTime: scenarioNow(),
      bookings: [...(business.bookings ?? []), ...bookings],
    });
    const slot = slots.find((item) => new Date(item.startsAt).getTime() === startsAt.getTime());
    if (!slot) throw new Error("booking:slot_unavailable");
    const items = bookingItemsForServices(services);
    const depositAmount = items.reduce((total, item) => total + item.depositAmount, 0);
    const totalPrice = items.reduce((total, item) => total + item.servicePrice, 0);
    const totalDurationMinutes = items.reduce((total, item) => total + item.durationMinutes, 0);
    const balanceDueAtBusiness = items.reduce((total, item) => total + item.balanceDueAtBusiness, 0);
    const first = services[0];
    const booking: Booking = {
      id: `booking-${Date.now()}`,
      businessId: business.id,
      customerId: session.userId,
      serviceId: first.id,
      serviceIds: services.map((service) => service.id),
      items,
      staffId: input.staffId,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      status: depositAmount > 0 ? "checkout" : "confirmed",
      source: "online",
      serviceName: first.name,
      businessName: business.name,
      businessCoverUrl: business.gallery.coverUrl,
      serviceSnapshot: { ...first },
      servicePrice: first.price ?? 0,
      totalDurationMinutes,
      totalPrice,
      depositAmount,
      paidTotal: 0,
      balanceDueAtBusiness,
      createdAt: scenarioNow().toISOString(),
      cancellationPolicy: business.cancellationPolicy ?? {
        freeWindowHours: policy.cancellationFreeHours,
        depositRefundPercent: policy.depositRefundPercent,
        noShowRefundPercent: policy.noShowRefundPercent,
      },
      commissionRate: business.commissionRate ?? policy.commissionRateDefault,
    };
    writeBookings([...bookings, booking]);
    if (depositAmount > 0) {
      const payment: Payment = {
        id: `payment-${booking.id}`,
        bookingId: booking.id,
        amount: depositAmount,
        kind: "deposit",
        status: "pending",
      };
      writePayments([...readPayments(), payment]);
    }
    return booking;
  },

  async pay(bookingId: string) {
    assertScenario();
    await scenarioDelay();
    const session = currentSession();
    if (!session.userId) throw new Error("booking:authentication_required");
    const bookings = readBookings();
    const booking = bookings.find((item) => item.id === bookingId);
    const payments = readPayments();
    const payment = payments.find((item) => item.bookingId === bookingId);
    if (!booking || booking.customerId !== session.userId || !payment || booking.status !== "checkout") {
      throw new Error("booking:payment_unavailable");
    }
    const outcome = readPaymentOutcome();
    const succeeded = outcome === "succeeded";
    const updatedPayment: Payment = { ...payment, status: outcome, paidAt: succeeded ? scenarioNow().toISOString() : undefined };
    const updatedBooking: Booking = {
      ...booking,
      status: succeeded ? "confirmed" : "checkout",
      paidTotal: succeeded ? booking.depositAmount : 0,
    };
    writePayments(payments.map((item) => item.id === payment.id ? updatedPayment : item));
    writeBookings(bookings.map((item) => item.id === booking.id ? updatedBooking : item));
    return { payment: updatedPayment, booking: updatedBooking };
  },

  async listMine() {
    assertScenario();
    await scenarioDelay();
    const session = currentSession();
    if (!session.userId || readScenario() === "empty") return [];
    return readBookings()
      .filter((booking) => booking.customerId === session.userId)
      .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  },

  async cancel(bookingId: string, by: "customer" | "business" | "staff") {
    assertScenario();
    await scenarioDelay();
    const session = currentSession();
    const bookings = readBookings();
    const booking = bookings.find((item) => item.id === bookingId);
    if (!booking || (by === "customer" && booking.customerId !== session.userId)) throw new Error("booking:not_found");
    if (booking.status !== "confirmed" && booking.status !== "in_progress") throw new Error("booking:not_cancellable");
    const refundedAmount = refundForBooking(booking, by, scenarioNow());
    const updated: Booking = { ...booking, status: "cancelled", cancelledBy: by, refundedAmount };
    writeBookings(bookings.map((item) => item.id === booking.id ? updated : item));
    return { booking: updated, refundedAmount };
  },
};
