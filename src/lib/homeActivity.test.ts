import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nextActiveBooking, readRecentlyViewedBusinessIds, rebookBusinessIds, recentBookingBusinessIds, recordBusinessView, topHomeCategoryIds } from "@/lib/homeActivity";
import type { Booking, BusinessSummary, Category } from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("home activity", () => {
  it("keeps recent views ordered and isolated by account", () => {
    recordBusinessView("aria-beauty", "customer-1");
    recordBusinessView("sport-life", "customer-1");
    recordBusinessView("aria-beauty", "customer-1");
    recordBusinessView("health-plus", "customer-2");
    expect(readRecentlyViewedBusinessIds("customer-1")).toEqual(["aria-beauty", "sport-life"]);
    expect(readRecentlyViewedBusinessIds("customer-2")).toEqual(["health-plus"]);
  });

  it("returns unique business IDs from own bookings newest first", () => {
    const bookings = [
      { businessId: "aria-beauty", startsAt: "2025-12-08T10:00:00+03:30" },
      { businessId: "sport-life", startsAt: "2025-12-11T10:00:00+03:30" },
      { businessId: "aria-beauty", startsAt: "2025-12-10T10:00:00+03:30" },
    ] as Booking[];
    expect(recentBookingBusinessIds(bookings)).toEqual(["sport-life", "aria-beauty"]);
  });

  it("finds the next active booking and rebook businesses", () => {
    const bookings = [
      { businessId: "aria-beauty", startsAt: "2025-12-20T10:00:00+03:30", status: "confirmed" },
      { businessId: "sport-life", startsAt: "2025-12-10T10:00:00+03:30", status: "confirmed" },
      { businessId: "auto-care", startsAt: "2025-12-09T10:00:00+03:30", status: "cancelled" },
      { businessId: "health-plus", startsAt: "2025-12-01T10:00:00+03:30", status: "completed" },
    ] as Booking[];
    const now = new Date("2025-12-08T08:00:00+03:30");
    expect(nextActiveBooking(bookings, now)?.businessId).toBe("sport-life");
    expect(nextActiveBooking(bookings, new Date("2026-01-01T00:00:00+03:30"))).toBeNull();
    expect(rebookBusinessIds(bookings)).toEqual(["aria-beauty", "sport-life", "health-plus"]);
  });

  it("chooses the two most-used categories, falling back to admin order", () => {
    const categories = [
      { id: "all" }, { id: "salon" }, { id: "car" }, { id: "sport" },
    ] as Category[];
    const businesses = [
      { id: "s1", categoryId: "salon" }, { id: "c1", categoryId: "car" }, { id: "sp1", categoryId: "sport" },
    ] as BusinessSummary[];
    expect(topHomeCategoryIds(categories, businesses, [], [])).toEqual(["salon", "car"]);
    const bookings = [
      { businessId: "c1", startsAt: "2025-12-01T10:00:00+03:30", status: "completed" },
      { businessId: "c1", startsAt: "2025-12-02T10:00:00+03:30", status: "completed" },
    ] as Booking[];
    expect(topHomeCategoryIds(categories, businesses, ["s1"], bookings)).toEqual(["car", "salon"]);
  });
});
