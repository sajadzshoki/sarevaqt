import { describe, expect, it } from "vitest";
import {
  businessAccess,
  canActOnBooking,
  canCreateSchedule,
  canEditScheduleRule,
  scopeBusinessPayload,
} from "./businessAccess";
import type { BusinessDetail, ModeBooking, Session } from "@/types/models";

const detail: BusinessDetail = {
  id: "business-test",
  ownerId: "owner-test",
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
  services: [],
  amenities: [],
  staff: [
    { id: "staff-ali", businessId: "business-test", userId: "user-ali", name: "علی", active: true },
    { id: "staff-maryam", businessId: "business-test", userId: "user-maryam", name: "مریم", active: true },
  ],
  scheduleRules: [
    { id: "shared", weekday: 0, startMinute: 600, endMinute: 1200, active: true },
    { id: "ali", staffId: "staff-ali", weekday: 0, startMinute: 600, endMinute: 700, active: true },
    { id: "maryam", staffId: "staff-maryam", weekday: 0, startMinute: 700, endMinute: 800, active: true },
  ],
  bookings: [],
};

const booking = (id: string, staffId?: string): ModeBooking => ({
  id,
  businessId: detail.id,
  staffId,
  startsAt: "2025-12-13T10:00:00+03:30",
  endsAt: "2025-12-13T11:00:00+03:30",
  status: "confirmed",
  source: "online",
});

const session = (patch: Partial<Session>): Session => ({
  role: "guest",
  userId: null,
  cityId: "tehran",
  neighborhoodId: null,
  ...patch,
});

const owner = session({ role: "business", userId: "owner-test", businessId: detail.id });
const staff = session({ role: "staff", userId: "user-ali", businessId: detail.id });
const stored = [booking("own", "staff-ali"), booking("other", "staff-maryam"), booking("unassigned")];

describe("business management authorization", () => {
  it("gives owners the complete business payload", () => {
    const result = scopeBusinessPayload(detail, owner, stored);
    expect(result.bookings?.map((item) => item.id).sort()).toEqual(["other", "own", "unassigned"]);
    expect(result.staff).toHaveLength(2);
    expect(result.scheduleRules).toHaveLength(3);
  });

  it("filters staff bookings, staff records and staff-specific schedules", () => {
    const result = scopeBusinessPayload({ ...detail, commissionRate: 10, commissionRateOverride: 12 }, staff, stored);
    expect(result.bookings?.map((item) => item.id)).toEqual(["own"]);
    expect(result.staff?.map((item) => item.id)).toEqual(["staff-ali"]);
    expect(result.scheduleRules?.map((item) => item.id)).toEqual(["shared", "ali"]);
    expect(result.commissionRate).toBeUndefined();
    expect(result.commissionRateOverride).toBeUndefined();
  });

  it("rejects guests and admin sessions without the dedicated dual-factor authentication", () => {
    expect(() => scopeBusinessPayload(detail, session({}), stored)).toThrow("business:forbidden");
    expect(businessAccess(detail, session({ role: "admin" })).allowed).toBe(false);
    expect(businessAccess(detail, session({ role: "admin", userId: "admin-1" })).allowed).toBe(false);
    expect(businessAccess(detail, session({ role: "admin", userId: "admin-1", adminAuthenticated: true })).allowed).toBe(true);
  });

  it("limits staff schedule writes to their own staff-specific rules", () => {
    expect(canEditScheduleRule(detail, staff, detail.scheduleRules?.[0] ?? {})).toBe(false);
    expect(canEditScheduleRule(detail, staff, detail.scheduleRules?.[1] ?? {})).toBe(true);
    expect(canEditScheduleRule(detail, staff, detail.scheduleRules?.[2] ?? {})).toBe(false);
    expect(canCreateSchedule(detail, staff, "staff-ali")).toBe(true);
    expect(canCreateSchedule(detail, staff, "staff-maryam")).toBe(false);
    expect(canCreateSchedule(detail, staff, undefined)).toBe(false);
    expect(canCreateSchedule(detail, owner, undefined)).toBe(true);
  });

  it("derives booking actions from the session instead of trusting the actor claim", () => {
    const ownBooking = { ...booking("own", "staff-ali"), customerId: "customer-test" };
    const otherBooking = { ...booking("other", "staff-maryam"), customerId: "customer-other" };
    const customer = session({ role: "customer", userId: "customer-test" });
    expect(canActOnBooking(detail, owner, ownBooking, "business")).toBe(true);
    expect(canActOnBooking(detail, staff, ownBooking, "staff")).toBe(true);
    expect(canActOnBooking(detail, staff, otherBooking, "staff")).toBe(false);
    expect(canActOnBooking(detail, customer, ownBooking, "customer")).toBe(true);
    expect(canActOnBooking(detail, customer, otherBooking, "customer")).toBe(false);
    expect(canActOnBooking(detail, customer, ownBooking, "business")).toBe(false);
  });
});
