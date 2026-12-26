import { describe, expect, it } from "vitest";
import { applyBookingTransition, canCustomerCancel, createBookingRecord, findAvailableBookingSlot, showVenueBalance } from "./bookingOperations";
import type { Booking, BusinessDetail, Service } from "@/types/models";

const service: Service = {
  id: "svc-test",
  name: "خدمت",
  durationMinutes: 60,
  price: 1_000_000,
  paymentMode: "deposit",
  depositKind: "fixed",
  depositValue: 100_000,
  active: true,
};

const business: BusinessDetail = {
  id: "business-test",
  name: "کسب‌وکار",
  category: "تست",
  isVerified: false,
  rating: 5,
  reviewCount: 0,
  address: "تهران",
  distanceKm: 1,
  isOpen: true,
  gallery: { coverUrl: "/cover.jpg", count: 1 },
  about: "",
  serviceCount: 1,
  services: [service],
  amenities: [],
  mode: "booking",
  scheduleRules: [{ id: "sat", weekday: 0, startMinute: 600, endMinute: 1200, active: true }],
  cancellationPolicy: { freeWindowHours: 6, depositRefundPercent: 20, noShowRefundPercent: 25 },
  commissionRate: 10,
};

function booking(patch: Partial<Booking> = {}): Booking {
  return {
    id: "booking-test",
    businessId: business.id,
    customerId: "customer-test",
    serviceId: service.id,
    serviceIds: [service.id],
    items: [],
    startsAt: "2025-12-13T10:00:00+03:30",
    endsAt: "2025-12-13T11:00:00+03:30",
    status: "confirmed",
    source: "online",
    serviceName: service.name,
    businessName: business.name,
    businessCoverUrl: business.gallery.coverUrl,
    serviceSnapshot: service,
    servicePrice: 1_000_000,
    totalDurationMinutes: 60,
    totalPrice: 1_000_000,
    depositAmount: 100_000,
    paidTotal: 100_000,
    balanceDueAtBusiness: 900_000,
    createdAt: "2025-12-01T12:00:00+03:30",
    cancellationPolicy: business.cancellationPolicy!,
    commissionRate: 10,
    ...patch,
  };
}

const factoryInput = {
  business,
  services: [service],
  startsAt: "2025-12-13T12:00:00+03:30",
  customerId: "customer-test",
  serverTime: "2025-12-10T09:41:00+03:30",
  bookings: [],
  cancellationPolicy: business.cancellationPolicy!,
  commissionRate: 10,
};

describe("booking status transitions", () => {
  it("allows confirmed to in_progress to completed and keeps completed terminal", () => {
    const started = applyBookingTransition(booking(), "in_progress", "business", "2025-12-13T10:00:00+03:30");
    expect(started.status).toBe("in_progress");
    const completed = applyBookingTransition(started, "completed", "staff", "2025-12-13T11:00:00+03:30");
    expect(completed.status).toBe("completed");
    expect(() => applyBookingTransition(completed, "cancelled", "business", "2025-12-13T11:00:00+03:30"))
      .toThrow("booking:not_cancellable");
  });

  it("refunds 100% for business cancellation and the configured no-show percentage", () => {
    const cancelled = applyBookingTransition(booking(), "cancelled", "business", "2025-12-13T09:00:00+03:30");
    expect(cancelled).toMatchObject({ status: "cancelled", cancelledBy: "business", refundedAmount: 100_000 });
    expect(() => applyBookingTransition(booking(), "no_show", "business", "2025-12-13T09:59:00+03:30"))
      .toThrow("booking:no_show_unavailable");
    expect(() => applyBookingTransition(booking(), "no_show", "business", "2025-12-13T10:00:00+03:30"))
      .toThrow("booking:no_show_unavailable");
    const noShow = applyBookingTransition(booking(), "no_show", "staff", "2025-12-13T10:00:01+03:30");
    expect(noShow).toMatchObject({ status: "no_show", refundedAmount: 25_000 });
    expect(() => applyBookingTransition(noShow, "completed", "business", "2025-12-13T11:00:00+03:30"))
      .toThrow("booking:invalid_transition");
  });

  it("blocks customer cancellation at and after the start but preserves business refunds", () => {
    const beforeStart = "2025-12-13T09:59:59+03:30";
    expect(canCustomerCancel(booking(), beforeStart)).toBe(true);
    expect(() => applyBookingTransition(booking(), "cancelled", "customer", beforeStart))
      .not.toThrow();
    for (const serverTime of ["2025-12-13T10:00:00+03:30", "2025-12-13T10:00:01+03:30"]) {
      expect(canCustomerCancel(booking(), serverTime)).toBe(false);
      expect(() => applyBookingTransition(booking(), "cancelled", "customer", serverTime))
        .toThrow("booking:not_cancellable");
      expect(applyBookingTransition(booking(), "cancelled", "business", serverTime))
        .toMatchObject({ status: "cancelled", refundedAmount: 100_000 });
    }
  });

  it("does not present a venue remainder for cancelled or completed bookings", () => {
    expect(showVenueBalance(booking({ status: "confirmed" }))).toBe(true);
    expect(showVenueBalance(booking({ status: "cancelled" }))).toBe(false);
    expect(showVenueBalance(booking({ status: "completed" }))).toBe(false);
  });

  it("uses the same overlap check for online and manual creation", () => {
    const online = createBookingRecord({ ...factoryInput, id: "online", source: "online" });
    const manual = createBookingRecord({ ...factoryInput, id: "manual", source: "manual" });
    expect(manual.startsAt).toBe(online.startsAt);
    expect(manual.endsAt).toBe(online.endsAt);
    const confirmedOnline = { ...online, status: "confirmed" as const };
    expect(findAvailableBookingSlot({ ...factoryInput, startsAt: online.startsAt, bookings: [confirmedOnline] })).toBeNull();
    expect(() => createBookingRecord({ ...factoryInput, id: "conflict", source: "manual", bookings: [confirmedOnline] }))
      .toThrow("booking:slot_unavailable");
  });
});
