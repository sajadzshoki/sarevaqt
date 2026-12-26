import { describe, expect, it } from "vitest";
import {
  calculateAvailability,
  calculateSlots,
  scheduleBreaksAreValid,
  serviceExceedsEveryWorkingBlock,
} from "./booking";
import type { BusinessDetail, ModeBooking, Service, Staff } from "@/types/models";

const hour: Service = {
  id: "svc-hour",
  name: "ساعت آزمایشی",
  durationMinutes: 60,
  price: 100_000,
  paymentMode: "deposit",
  depositKind: "fixed",
  depositValue: 10_000,
  active: true,
};

const business: BusinessDetail = {
  id: "business-a",
  name: "کسب‌وکار آزمایشی",
  category: "آزمایشی",
  isVerified: true,
  rating: 5,
  reviewCount: 0,
  address: "تهران",
  distanceKm: 1,
  isOpen: true,
  gallery: { coverUrl: "/cover.jpg", count: 1 },
  about: "",
  serviceCount: 1,
  services: [hour],
  amenities: [],
  mode: "booking",
  scheduleRules: [{ id: "sat", weekday: 0, startMinute: 600, endMinute: 960, active: true }],
};

const serverTime = "2025-12-10T09:00:00+03:30";
const at = (time: string) => `2025-12-13T${time}:00+03:30`;

function booking(patch: Partial<ModeBooking> = {}): ModeBooking {
  return {
    id: "existing",
    businessId: business.id,
    startsAt: at("10:00"),
    endsAt: at("11:00"),
    status: "confirmed",
    source: "online",
    ...patch,
  };
}

function staff(id: string, patch: Partial<Staff> = {}): Staff {
  return {
    id,
    businessId: business.id,
    name: id,
    active: true,
    serviceIds: [hour.id],
    ...patch,
  };
}

describe("group A working hours and half-open breaks", () => {
  it("allows 11:00 and 14:00 but rejects 11:30 and 12:30 around a 12:00–14:00 break", () => {
    const withBreak: BusinessDetail = {
      ...business,
      breaks: [{ id: "lunch", weekday: 0, startMinute: 720, endMinute: 840, active: true }],
    };
    const result = calculateAvailability({
      business: withBreak,
      services: [hour],
      requestedDate: "2025-12-13",
      serverTime,
    });
    const starts = result.slots.map((slot) => slot.startsAt);
    expect(starts).toContain(at("11:00"));
    expect(starts).toContain(at("14:00"));
    expect(starts).not.toContain(at("11:30"));
    expect(starts).not.toContain(at("12:30"));
    // Break-only cells are not exposed as taken/customer cells.
    expect(result.takenSlots).toEqual([]);
  });

  it("accepts adjacent contained breaks and rejects overlap or breaks outside hours", () => {
    const rules = business.scheduleRules!;
    const lunch = { id: "lunch", weekday: 0, startMinute: 720, endMinute: 840, active: true };
    const adjacent = { id: "adjacent", weekday: 0, startMinute: 840, endMinute: 900, active: true };
    expect(scheduleBreaksAreValid([lunch, adjacent], rules)).toBe(true);
    expect(scheduleBreaksAreValid([lunch, { ...adjacent, startMinute: 800 }], rules)).toBe(false);
    expect(scheduleBreaksAreValid([lunch, lunch], rules)).toBe(false);
    expect(scheduleBreaksAreValid([{ ...lunch, startMinute: 570 }], rules)).toBe(false);
  });

  it("requires the full summed multi-service duration to fit one working block", () => {
    const first = { ...hour, id: "svc-a", durationMinutes: 45 };
    const second = { ...hour, id: "svc-b", durationMinutes: 45 };
    const shortDay: BusinessDetail = {
      ...business,
      scheduleRules: [{ id: "sat", weekday: 0, startMinute: 600, endMinute: 660, active: true }],
    };
    expect(calculateSlots({ business: shortDay, service: first, date: at("12:00"), serverTime })).not.toEqual([]);
    expect(calculateSlots({ business: shortDay, services: [first, second], date: at("12:00"), serverTime })).toEqual([]);
  });
});

describe("group A staff schedules and capacity", () => {
  it("uses a defined staff schedule instead of unioning business hours", () => {
    const withStaff: BusinessDetail = {
      ...business,
      staff: [staff("ali", {
        scheduleRules: [{ id: "ali-sat", weekday: 0, startMinute: 720, endMinute: 840, active: true }],
      })],
    };
    const starts = calculateSlots({
      business: withStaff,
      service: hour,
      staffId: "ali",
      date: at("12:00"),
      serverTime,
    }).map((slot) => slot.startsAt);
    expect(starts).toEqual([at("12:00"), at("12:30"), at("13:00")]);
    expect(starts).not.toContain(at("10:00"));
  });

  it("assigns a free capable member for any staff and exposes taken times only when all staff are busy", () => {
    const withStaff: BusinessDetail = {
      ...business,
      staff: [staff("ali"), staff("maryam")],
    };
    const aliBooking = booking({ id: "ali-booking", staffId: "ali" });
    const anySlot = calculateSlots({
      business: withStaff,
      service: hour,
      date: at("12:00"),
      serverTime,
      bookings: [aliBooking],
    }).find((slot) => slot.startsAt === at("10:00"));
    expect(anySlot?.staffId).toBe("maryam");

    const result = calculateAvailability({
      business: withStaff,
      services: [hour],
      requestedDate: "2025-12-13",
      serverTime,
      bookings: [aliBooking, booking({ id: "maryam-booking", staffId: "maryam" })],
    });
    expect(result.slots.some((slot) => slot.startsAt === at("10:00"))).toBe(false);
    expect(result.takenSlots.some((slot) => slot.startsAt === at("10:00"))).toBe(true);
  });

  it("keeps capacity one when no staff exist and returns occupied intervals separately", () => {
    const result = calculateAvailability({
      business,
      services: [hour],
      requestedDate: "2025-12-13",
      serverTime,
      bookings: [booking()],
    });
    expect(result.slots.some((slot) => slot.startsAt === at("10:00"))).toBe(false);
    expect(result.takenSlots.map((slot) => slot.startsAt)).toEqual([at("10:00"), at("10:30")]);
  });
});

describe("group A payment holds", () => {
  it("holds a checkout for ten minutes and releases it at the exact expiry", () => {
    const held = booking({
      id: "held",
      status: "checkout",
      createdAt: serverTime,
      paymentExpiresAt: "2025-12-10T09:10:00+03:30",
    });
    const input = { business, service: hour, date: at("12:00"), bookings: [held] };
    expect(calculateSlots({ ...input, serverTime: "2025-12-10T09:09:59+03:30" })
      .some((slot) => slot.startsAt === at("10:00"))).toBe(false);
    expect(calculateSlots({ ...input, serverTime: "2025-12-10T09:10:00+03:30" })
      .some((slot) => slot.startsAt === at("10:00"))).toBe(true);
  });

  it("releases a failed checkout immediately when its release instant has passed", () => {
    const failed = booking({
      id: "failed",
      status: "checkout",
      createdAt: serverTime,
      paymentExpiresAt: serverTime,
    });
    expect(calculateSlots({
      business,
      service: hour,
      date: at("12:00"),
      serverTime: "2025-12-10T09:01:00+03:30",
      bookings: [failed],
    }).some((slot) => slot.startsAt === at("10:00"))).toBe(true);
  });
});

describe("group A owner warnings", () => {
  it("does not confuse missing capable staff with an oversized service", () => {
    const withoutCapableStaff: BusinessDetail = {
      ...business,
      staff: [staff("ali", { serviceIds: ["another-service"] })],
    };
    expect(serviceExceedsEveryWorkingBlock(withoutCapableStaff, [hour])).toBe(false);
  });

  it("warns only when the service exceeds every continuous free working block", () => {
    const shortBlock: BusinessDetail = {
      ...business,
      scheduleRules: [{ id: "sat", weekday: 0, startMinute: 600, endMinute: 659, active: true }],
    };
    expect(serviceExceedsEveryWorkingBlock(shortBlock, [hour])).toBe(true);
    expect(serviceExceedsEveryWorkingBlock(business, [hour])).toBe(false);
    const splitWindows: BusinessDetail = {
      ...business,
      scheduleRules: [
        { id: "morning", weekday: 0, startMinute: 600, endMinute: 720, active: true },
        { id: "afternoon", weekday: 0, startMinute: 840, endMinute: 900, active: true },
      ],
      breaks: [{ id: "afternoon-break", weekday: 0, startMinute: 840, endMinute: 870, active: true }],
    };
    expect(serviceExceedsEveryWorkingBlock(splitWindows, [hour])).toBe(false);
  });
});
