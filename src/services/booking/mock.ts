import policyJson from "@/mocks/policy.json";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings, readPaymentOutcome, readPayments, writeBookings, writePayments } from "@/mocks/bookingStore";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { readJson } from "@/mocks/store";
import { balanceForService, calculateSlots, depositForService, refundForBooking, validateDepositConfiguration } from "@/lib/booking";
import type { Booking, BusinessDetail, Payment, Session, Service } from "@/types/models";
import type { BookingService, CreateBookingInput, SlotRequest } from "../types";
import { guestSession } from "../session/defaults";

const policy = policyJson;

function context(businessId: string, serviceId: string): { business: BusinessDetail; service: Service } | null {
  const detail = findBusinessDetail(businessId);
  if (!detail) return null;
  const business = { ...detail, mode: readBusinessMode(detail.id, detail.mode ?? "booking") };
  const service = business.services.find((item) => item.id === serviceId && item.active !== false);
  return service ? { business, service } : null;
}

function currentSession(): Session {
  return readJson<Session>("session", guestSession());
}

function assertScenario(): void {
  if (readScenario() === "error") throw new Error("scenario: error");
}

export const mockBookingService: BookingService = {
  async getSlots(request: SlotRequest) {
    assertScenario();
    await scenarioDelay();
    if (readScenario() === "empty") return [];
    const value = context(request.businessId, request.serviceId);
    if (!value) return [];
    if (request.staffId && !value.business.staff?.some((staff) => staff.id === request.staffId && staff.active)) return [];
    const bookings = [...(value.business.bookings ?? []), ...readBookings()];
    return calculateSlots({
      business: value.business,
      service: value.service,
      date: request.date,
      staffId: request.staffId,
      serverTime: scenarioNow(),
      bookings,
    });
  },

  async create(input: CreateBookingInput) {
    assertScenario();
    await scenarioDelay();
    const session = currentSession();
    if (!session.userId) throw new Error("booking:authentication_required");
    const value = context(input.businessId, input.serviceId);
    if (!value || (value.business.mode ?? "booking") === "showcase") throw new Error("booking:not_available");
    const { business, service } = value;
    if (!validateDepositConfiguration(service, policy)) throw new Error("booking:invalid_deposit");
    if (input.staffId && !business.staff?.some((staff) => staff.id === input.staffId && staff.active)) {
      throw new Error("booking:invalid_staff");
    }
    const startsAt = new Date(input.startsAt);
    if (Number.isNaN(startsAt.getTime())) throw new Error("booking:invalid_slot");
    const bookings = [...readBookings()];
    const slots = calculateSlots({
      business,
      service,
      date: startsAt,
      staffId: input.staffId,
      serverTime: scenarioNow(),
      bookings: [...(business.bookings ?? []), ...bookings],
    });
    const slot = slots.find((item) => new Date(item.startsAt).getTime() === startsAt.getTime());
    if (!slot) throw new Error("booking:slot_unavailable");
    const depositAmount = depositForService(service);
    const booking: Booking = {
      id: `booking-${Date.now()}`,
      businessId: business.id,
      customerId: session.userId,
      serviceId: service.id,
      staffId: input.staffId,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      status: depositAmount > 0 ? "checkout" : "confirmed",
      source: "online",
      serviceName: service.name,
      businessName: business.name,
      businessCoverUrl: business.gallery.coverUrl,
      serviceSnapshot: { ...service },
      servicePrice: service.price ?? 0,
      depositAmount,
      paidTotal: 0,
      balanceDueAtBusiness: balanceForService(service),
      createdAt: scenarioNow().toISOString(),
      cancellationPolicy: {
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
