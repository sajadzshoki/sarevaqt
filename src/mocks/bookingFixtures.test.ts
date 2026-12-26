import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generatedBookings } from "./adminDataset";
import { mockBookingStatus, rebaseBookingFixture, relativeSeedBookings } from "./bookingFixtures";
import { writeJson } from "./store";
import { tehranDayKey } from "@/lib/booking";
import type { Booking } from "@/types/models";

const now = "2026-12-24T09:41:00+03:30";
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
  writeJson("now", now);
});

afterEach(() => vi.unstubAllGlobals());

describe("relative booking fixtures", () => {
  it("moves seed timestamps to the current Tehran day without stale confirmed past rows", () => {
    const bookings = relativeSeedBookings(now);
    const upcoming = bookings.find((booking) => booking.id === "booking-1042");
    expect(upcoming?.startsAt).toBe("2026-12-25T10:00:00+03:30");
    expect(upcoming?.status).toBe("confirmed");
    expect(tehranDayKey(upcoming!.startsAt)).toBe("2026-12-25");
    for (const booking of bookings) {
      if (booking.status === "confirmed") expect(new Date(booking.startsAt).getTime()).toBeGreaterThan(new Date(now).getTime());
    }
  });

  it("normalizes active generated rows and leaves custom records untouched", () => {
    for (const booking of generatedBookings()) {
      if (booking.status === "confirmed") expect(new Date(booking.startsAt).getTime()).toBeGreaterThan(new Date(now).getTime());
    }
    const seed = relativeSeedBookings(now)[0]!;
    const custom = { ...seed, id: "customer-created" } as Booking;
    expect(rebaseBookingFixture(custom, now)).toBe(custom);
    expect(mockBookingStatus({ status: "confirmed", startsAt: "2026-12-24T08:00:00+03:30", endsAt: "2026-12-24T09:00:00+03:30" }, now))
      .toBe("completed");
  });
});
