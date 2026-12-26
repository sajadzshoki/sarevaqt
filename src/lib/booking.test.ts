import { describe, expect, it } from "vitest";
import {
  calculateAvailability,
  calculateSlots,
  bookingItemsForServices,
  commissionForBooking,
  depositForService,
  refundForBooking,
  validateDepositConfiguration,
} from "./booking";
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

const secondService: Service = {
  id: "svc-second",
  name: "خدمت دوم",
  durationMinutes: 30,
  price: 500_000,
  paymentMode: "deposit",
  depositKind: "fixed",
  depositValue: 100_000,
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
    serviceIds: [service.id],
    items: [{
      serviceId: service.id,
      serviceName: service.name,
      serviceSnapshot: service,
      durationMinutes: service.durationMinutes!,
      servicePrice: service.price!,
      depositAmount: 100_000,
      balanceDueAtBusiness: 1_150_000,
    }],
    startsAt: "2025-12-10T12:00:00+03:30",
    endsAt: "2025-12-10T13:30:00+03:30",
    status: "confirmed",
    source: "online",
    serviceName: service.name,
    businessName: business.name,
    businessCoverUrl: business.gallery.coverUrl,
    serviceSnapshot: service,
    servicePrice: service.price!,
    totalDurationMinutes: service.durationMinutes!,
    totalPrice: service.price!,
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

describe("multi-service bookings", () => {
  it("uses one continuous aggregate duration and rejects conflicting starts", () => {
    const shortA = { ...service, id: "svc-a", durationMinutes: 30 };
    const shortB = { ...secondService, id: "svc-b", durationMinutes: 30 };
    const slots = calculateSlots({
      business: { ...business, services: [shortA, shortB] },
      services: [shortA, shortB],
      date: "2025-12-20T12:00:00+03:30",
      serverTime: "2025-12-10T09:41:00+03:30",
      bookings: [{
        ...existing,
        startsAt: "2025-12-20T10:00:00+03:30",
        endsAt: "2025-12-20T10:30:00+03:30",
      }],
    });
    expect(slots[0]?.startsAt).toBe("2025-12-20T10:30:00+03:30");
    expect(new Date(slots[0]?.endsAt ?? "").getTime() - new Date(slots[0]?.startsAt ?? "").getTime()).toBe(60 * 60_000);
    expect(slots.some((slot) => slot.startsAt === "2025-12-20T10:00:00+03:30")).toBe(false);
  });

  it("only offers staff capable of every selected service", () => {
    const capableBusiness: BusinessDetail = {
      ...business,
      services: [service, secondService],
      staff: [
        { id: "ali", businessId: business.id, name: "علی", active: true, serviceIds: [service.id] },
        { id: "maryam", businessId: business.id, name: "مریم", active: true, serviceIds: [service.id, secondService.id] },
      ],
    };
    const input = {
      business: capableBusiness,
      services: [service, secondService],
      date: "2025-12-20T12:00:00+03:30",
      serverTime: "2025-12-10T09:41:00+03:30",
    };
    expect(calculateSlots({ ...input, staffId: "ali" })).toEqual([]);
    expect(calculateSlots({ ...input, staffId: "maryam" }).length).toBeGreaterThan(0);
    expect(calculateSlots({ ...input, staffId: "missing" })).toEqual([]);
  });

  it("sums item prices, durations and deposits and uses the aggregate for refund/commission", () => {
    const items = bookingItemsForServices([service, secondService]);
    const multi = booking({
      serviceIds: [service.id, secondService.id],
      items,
      totalDurationMinutes: 120,
      totalPrice: 1_750_000,
      depositAmount: 350_000,
      paidTotal: 350_000,
      balanceDueAtBusiness: 1_400_000,
      cancellationPolicy: { freeWindowHours: 6, depositRefundPercent: 25, noShowRefundPercent: 25 },
    });
    expect(items.map((item) => item.serviceId)).toEqual([service.id, secondService.id]);
    expect(items[1]?.serviceSnapshot).toEqual(secondService);
    expect(items.reduce((sum, item) => sum + item.durationMinutes, 0)).toBe(120);
    expect(items.reduce((sum, item) => sum + item.servicePrice, 0)).toBe(1_750_000);
    expect(items.reduce((sum, item) => sum + item.depositAmount, 0)).toBe(350_000);
    expect(items.reduce((sum, item) => sum + item.balanceDueAtBusiness, 0)).toBe(1_400_000);
    expect(refundForBooking(multi, "customer", "2025-12-10T08:00:00+03:30")).toBe(350_000);
    expect(refundForBooking(multi, "customer", "2025-12-10T05:00:00+03:30")).toBe(87_500);
    expect(commissionForBooking(multi)).toBe(35_000);
    expect(commissionForBooking(multi, 87_500)).toBe(26_250);
  });
});

describe("booking availability days", () => {
  it("starts today, respects the horizon and preselects the first available day", () => {
    const result = calculateAvailability({
      business: { ...business, bookingHorizonDays: 2 },
      services: [service],
      serverTime: "2025-12-12T09:00:00+03:30",
    });
    expect(result.days).toHaveLength(2);
    expect(result.days[0]).toMatchObject({ date: "2025-12-12", available: false, reason: "closed" });
    expect(result.date).toBe("2025-12-13");
    expect(result.slots[0]?.startsAt).toBe("2025-12-13T10:00:00+03:30");
  });

  it("marks a working day full when all its times are past", () => {
    const result = calculateAvailability({
      business: { ...business, bookingHorizonDays: 1 },
      services: [service],
      serverTime: "2025-12-13T21:00:00+03:30",
    });
    expect(result.days[0]).toMatchObject({ available: false, reason: "full", slotCount: 0 });
    expect(result.date).toBeNull();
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
