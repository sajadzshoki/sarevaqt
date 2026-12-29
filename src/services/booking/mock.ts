import { readPolicy } from "@/mocks/policyStore";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings, readPaymentOutcome, readPayments, withBookingMutationLock, writeBookings, writePayments } from "@/mocks/bookingStore";
import { appendLedgerEntries } from "@/mocks/ledgerStore";
import { paymentLedgerEntries, refundLedgerEntries } from "@/lib/ledger";
import { applyBookingTransition, createBookingRecord, findAvailableBookingSlot, nextBookingId } from "@/lib/bookingOperations";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { readJson } from "@/mocks/store";
import { canActOnBooking, isActiveStaffMember } from "@/lib/businessAccess";
import { canBookBusiness } from "@/lib/businessStatus";
import { invalidateBusinessCache } from "@/lib/businessCache";
import {
  bookingHorizonDays,
  calculateAvailability,
  calculateSlots,
  cancellationPolicyForBusiness,
  capableStaffForServices,
  commissionRateForBusiness,
  isBookableService,
  paidDepositAmount,
  staffCanProvideServices,
  validateDepositConfiguration,
} from "@/lib/booking";
import { referralDiscountFor, referralSettingsFor } from "@/lib/referral";
import {
  attachCoupon,
  readReferralCoupons,
  releaseExpiredCheckoutCoupons,
  restoreCouponForBooking,
} from "@/mocks/referralStore";
import { applyReferralBookingEffects } from "@/mocks/referralEffects";
import type { Booking, BusinessDetail, Payment, Session, Service } from "@/types/models";
import type { BookingService, CreateBookingInput, SlotRequest } from "../types";
import { guestSession } from "../session/defaults";
import { assertBookingServiceLimit, bookingServiceLimitAllowed } from "../packages/mockShared";

function context(
  businessId: string,
  serviceIds: readonly string[],
): { business: BusinessDetail; services: Service[] } | null {
  if (serviceIds.length === 0 || new Set(serviceIds).size !== serviceIds.length) return null;
  const detail = findBusinessDetail(businessId);
  if (!detail) return null;
  const business = { ...detail, mode: readBusinessMode(detail.id, detail.mode ?? "booking") };
  if (!canBookBusiness(business)) return null;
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
    takenSlots: [],
  };
}

const mockBookingServiceImpl: BookingService = {
  async getSlots(request: SlotRequest) {
    assertScenario();
    await scenarioDelay();
    if (readScenario() === "empty") return [];
    const value = context(request.businessId, [request.serviceId]);
    if (!value || !bookingServiceLimitAllowed(request.businessId, 1)) return [];
    if (request.staffId && !value.business.staff?.some((staff) => staff.id === request.staffId && isActiveStaffMember(staff))) return [];
    const bookings = [...(value.business.bookings ?? []), ...readBookings()];
    return calculateSlots({
      business: value.business,
      services: value.services,
      date: request.date,
      staffId: request.staffId,
      serverTime: scenarioNow(),
      bookings,
      paymentHoldMinutes: readPolicy().paymentHoldMinutes,
    });
  },

  async getAvailability(request) {
    assertScenario();
    await scenarioDelay();
    const value = context(request.businessId, request.serviceIds);
    if (!value || readScenario() === "empty"
      || !bookingServiceLimitAllowed(request.businessId, request.serviceIds.length)) {
      return emptyAvailability(value?.business);
    }
    return calculateAvailability({
      business: value.business,
      services: value.services,
      staffId: request.staffId,
      requestedDate: request.date,
      serverTime: scenarioNow(),
      bookings: [...(value.business.bookings ?? []), ...readBookings()],
      paymentHoldMinutes: readPolicy().paymentHoldMinutes,
    });
  },

  async create(input: CreateBookingInput) {
    assertScenario();
    await scenarioDelay();
    const session = currentSession();
    if (!session.userId || session.role !== "customer") throw new Error("booking:authentication_required");
    const serviceIds = input.serviceIds.length > 0
      ? input.serviceIds
      : input.serviceId ? [input.serviceId] : [];
    const value = context(input.businessId, serviceIds);
    if (!value || (value.business.mode ?? "booking") === "showcase") throw new Error("booking:not_available");
    const { business, services } = value;
    assertBookingServiceLimit(input.businessId, services.length);
    if (services.some((service) => !isBookableService(service))) throw new Error("booking:not_available");
    if (services.some((service) => !validateDepositConfiguration(service, readPolicy()))) {
      throw new Error("booking:invalid_deposit");
    }
    if (input.staffId) {
      const staff = business.staff?.find((item) => item.id === input.staffId && isActiveStaffMember(item));
      if (!staff || !staffCanProvideServices(staff, services)) throw new Error("booking:invalid_staff");
    } else if ((business.staff?.length ?? 0) > 0 && capableStaffForServices(business, services).length === 0) {
      throw new Error("booking:invalid_staff");
    }
    const bookings = [...readBookings()];
    const serverTime = scenarioNow();
    let booking = createBookingRecord({
      id: nextBookingId(),
      business,
      services,
      startsAt: input.startsAt,
      staffId: input.staffId,
      customerId: session.userId,
      source: "online",
      serverTime,
      bookings: [...(business.bookings ?? []), ...bookings],
      cancellationPolicy: cancellationPolicyForBusiness(business, readPolicy()),
      commissionRate: commissionRateForBusiness(business, readPolicy()),
      paymentHoldMinutes: readPolicy().paymentHoldMinutes,
    });
    // REF-2 (D138): at most one coupon per booking, deposit bookings only.
    // The discount is recomputed server-side from the coupon's frozen terms;
    // the booking keeps the full deposit as its business-share basis and the
    // snapshot below freezes the terms for refunds and reporting.
    if (input.referralCouponId) {
      releaseExpiredCheckoutCoupons(serverTime);
      if (!referralSettingsFor(readPolicy()).enabled || booking.depositAmount <= 0) {
        throw new Error("booking:coupon_unavailable");
      }
      const coupon = readReferralCoupons().find((item) => item.id === input.referralCouponId);
      if (!coupon || coupon.userId !== session.userId || coupon.status !== "available") {
        throw new Error("booking:coupon_unavailable");
      }
      const discount = referralDiscountFor(booking.depositAmount, booking.commissionRate, coupon.terms);
      try {
        attachCoupon(coupon.id, session.userId, booking.id, discount, serverTime.toISOString());
      } catch {
        throw new Error("booking:coupon_unavailable");
      }
      booking = {
        ...booking,
        referralCouponId: coupon.id,
        referralDiscountAmount: discount,
        referralSnapshot: { ...coupon.terms },
      };
    }
    writeBookings([...bookings, booking]);
    invalidateBusinessCache();
    if (booking.depositAmount > 0) {
      const payment: Payment = {
        id: `payment-${booking.id}`,
        bookingId: booking.id,
        amount: paidDepositAmount(booking),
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
    if (!session.userId || session.role !== "customer") throw new Error("booking:authentication_required");
    const bookings = readBookings();
    const booking = bookings.find((item) => item.id === bookingId);
    const payments = readPayments();
    const payment = payments.find((item) => item.bookingId === bookingId);
    if (!booking || booking.customerId !== session.userId || !payment || booking.status !== "checkout") {
      throw new Error("booking:payment_unavailable");
    }
    const serverTime = scenarioNow();
    const outcome = readPaymentOutcome();
    const succeeded = outcome === "succeeded";
    const paidAt = succeeded ? serverTime.toISOString() : undefined;
    const updatedPayment: Payment = { ...payment, status: outcome, paidAt };
    let updatedBooking: Booking = {
      ...booking,
      status: succeeded ? "confirmed" : "checkout",
      paidTotal: succeeded ? paidDepositAmount(booking) : 0,
      paymentExpiresAt: succeeded ? undefined : serverTime.toISOString(),
    };
    if (succeeded) {
      const detail = findBusinessDetail(booking.businessId);
      if (!detail || !canBookBusiness(detail)) throw new Error("booking:payment_unavailable");
      const business = { ...detail, mode: readBusinessMode(detail.id, detail.mode ?? "booking") };
      const services = booking.items.length > 0
        ? booking.items.map((item) => item.serviceSnapshot)
        : [booking.serviceSnapshot];
      // Exclude only this checkout; every other current hold/booking is rechecked atomically.
      const slot = findAvailableBookingSlot({
        business,
        services,
        startsAt: booking.startsAt,
        staffId: booking.staffId,
        serverTime,
        bookings: [...(business.bookings ?? []), ...bookings],
        paymentHoldMinutes: readPolicy().paymentHoldMinutes,
        ignoreBookingId: booking.id,
      });
      if (!slot) throw new Error("booking:slot_unavailable");
      updatedBooking = { ...updatedBooking, staffId: slot.staffId };
    }
    writePayments(payments.map((item) => item.id === payment.id ? updatedPayment : item));
    writeBookings(bookings.map((item) => item.id === booking.id ? updatedBooking : item));
    invalidateBusinessCache();
    if (succeeded) {
      appendLedgerEntries(paymentLedgerEntries(updatedBooking, paidAt ?? serverTime.toISOString()));
    } else if (booking.referralCouponId) {
      // REF-2: a failed payment never consumed the coupon.
      restoreCouponForBooking(booking.id, serverTime.toISOString());
    }
    return { payment: updatedPayment, booking: updatedBooking };
  },

  async listMine() {
    assertScenario();
    await scenarioDelay();
    const session = currentSession();
    if (!session.userId || session.role !== "customer" || readScenario() === "empty") return [];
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
    if (!booking) throw new Error("booking:not_found");
    const detail = findBusinessDetail(booking.businessId);
    const allowed = detail ? canActOnBooking(detail, session, booking, by) : false;
    if (!allowed) throw new Error(by === "customer" ? "booking:not_found" : "booking:forbidden");
    const serverTime = scenarioNow();
    const updated = applyBookingTransition(booking, "cancelled", by, serverTime);
    const refundedAmount = updated.refundedAmount ?? 0;
    writeBookings(bookings.map((item) => item.id === booking.id ? updated : item));
    const ledger = refundLedgerEntries(updated, refundedAmount, serverTime.toISOString());
    appendLedgerEntries(ledger);
    applyReferralBookingEffects(booking, updated, serverTime.toISOString());
    invalidateBusinessCache();
    return { booking: updated, refundedAmount, ledger };
  },
};

export const mockBookingService: BookingService = {
  ...mockBookingServiceImpl,
  create: (input) => withBookingMutationLock(async () => mockBookingServiceImpl.create(input)),
  pay: (bookingId) => withBookingMutationLock(async () => mockBookingServiceImpl.pay(bookingId)),
};
