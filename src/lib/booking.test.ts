import { describe, expect, it } from "vitest";
import { calculateSlots, depositForService, refundForBooking, validateDepositConfiguration } from "./booking";
import type { Booking, BusinessDetail, ModeBooking, Service } from "@/types/models";

const service: Service = {
  id: "svc-test",
  name: "خدمت آزمایشی",
  durationMinutes: 90,
  price: 1_250_000,
  paymentMode: "deposit",
  depositKind: "percent",
  depositValue: 20,
  active: true,
};

const business: BusinessDetail = {
  id: "business-test",
  name: "کسب‌وکار آزمایشی",
  category: "آزمایشی",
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
};

const existing: ModeBooking = {
  id: "existing",
  businessId: business.id,
  startsAt: "2025-12-13T10:00:00+03:30",
  endsAt: "2025-12-13T11:30:00+03:30",
  status: "confirmed",
  source: "online",
};

function booking(patch: Partial<Booking> = {}): Booking {
  return {
    id: "booking-test",
    businessId: business.id,
    customerId: "customer-test",
    serviceId: service.id,
    startsAt: "2025-12-10T12:00:00+03:30",
    endsAt: "2025-12-10T13:30:00+03:30",
    status: "confirmed",
    source: "online",
    serviceName: service.name,
    businessName: business.name,
    businessCoverUrl: business.gallery.coverUrl,
    serviceSnapshot: service,
    servicePrice: service.price!,
    depositAmount: 100_000,
    paidTotal: 100_000,
    balanceDueAtBusiness: 1_150_000,
    createdAt: "2025-12-01T12:00:00+03:30",
    cancellationPolicy: { freeWindowHours: 6, depositRefundPercent: 0, noShowRefundPercent: 25 },
    commissionRate: 10,
    ...patch,
  };
}

describe("deposit calculations", () => {
  it("charges only the configured deposit and caps it at the price", () => {
    expect(depositForService(service)).toBe(250_000);
    expect(depositForService({ ...service, depositKind: "fixed", depositValue: 100_000 })).toBe(100_000);
    expect(depositForService({ ...service, depositKind: "fixed", depositValue: 9_000_000 })).toBe(1_250_000);
    expect(depositForService({ ...service, paymentMode: "none" })).toBe(0);
  });

  it("rounds percent deposits to integer Toman", () => {
    expect(depositForService({ ...service, price: 101, depositValue: 50 })).toBe(51);
  });

  it("rejects values outside admin limits or above the service price", () => {
    const limits = { depositMinPercent: 0, depositMaxPercent: 50, depositMinFixed: 0, depositMaxFixed: 5_000_000 };
    expect(validateDepositConfiguration(service, limits)).toBe(true);
    expect(validateDepositConfiguration({ ...service, depositKind: "fixed", depositValue: 2_000_000 }, limits)).toBe(false);
    expect(validateDepositConfiguration({ ...service, depositValue: 80 }, limits)).toBe(false);
  });
});

describe("slot calculation", () => {
  it("uses Saturday-first weekdays and removes overlapping slots", () => {
    const slots = calculateSlots({
      business,
      service,
      date: "2025-12-13T12:00:00+03:30",
      serverTime: "2025-12-10T09:41:00+03:30",
      bookings: [existing],
    });
    expect(new Date(slots[0]?.startsAt ?? "").toISOString()).toBe(new Date("2025-12-13T11:30:00+03:30").toISOString());
    expect(slots.some((slot) => slot.startsAt === "2025-12-13T10:00:00+03:30")).toBe(false);
    expect(new Date(slots.at(-1)?.endsAt ?? "").toISOString()).toBe(new Date("2025-12-13T20:00:00+03:30").toISOString());
  });

  it("returns no slots for showcase businesses", () => {
    expect(calculateSlots({
      business: { ...business, mode: "showcase" },
      service,
      date: "2025-12-13T12:00:00+03:30",
      serverTime: "2025-12-10T09:41:00+03:30",
    })).toEqual([]);
  });
});

describe("deposit refunds", () => {
  it("refunds 100% inside the free window and only the deposit afterward", () => {
    expect(refundForBooking(booking(), "customer", "2025-12-10T08:00:00+03:30")).toBe(100_000);
    expect(refundForBooking(booking(), "customer", "2025-12-10T05:00:00+03:30")).toBe(0);
  });

  it("uses business cancellation and no-show percentages on the deposit", () => {
    expect(refundForBooking(booking(), "business", "2025-12-10T05:00:00+03:30")).toBe(100_000);
    expect(refundForBooking(booking(), "customer", "2025-12-10T05:00:00+03:30", "no_show")).toBe(25_000);
  });
});
