import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readRecentlyViewedBusinessIds, recentBookingBusinessIds, recordBusinessView } from "@/lib/homeActivity";
import type { Booking } from "@/types/models";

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
});
