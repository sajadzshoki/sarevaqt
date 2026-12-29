import seedBookings from "./bookings.json";
import { scenarioNow } from "./scenario";
import { tehranDayKey } from "@/lib/booking";
import type { Booking } from "@/types/models";

const FIXTURE_TODAY = "2025-12-10";
const DAY_MS = 86_400_000;
const seed = seedBookings as Booking[];
const seedById = new Map(seed.map((booking) => [booking.id, booking]));
export const seedBookingIds = new Set(seedById.keys());

function shiftDateKey(key: string, days: number): string {
  const date = new Date(`${key}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return key;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function shiftIso(iso: string, days: number): string {
  const match = /^(\d{4}-\d{2}-\d{2})(T.*)$/.exec(iso);
  if (!match) return iso;
  return `${shiftDateKey(match[1], days)}${match[2]}`;
}

function fixtureShift(serverTime: Date | string): number {
  const now = new Date(serverTime);
  if (Number.isNaN(now.getTime())) return 0;
  const current = Date.parse(`${tehranDayKey(now)}T00:00:00Z`);
  const original = Date.parse(`${FIXTURE_TODAY}T00:00:00Z`);
  return Math.round((current - original) / DAY_MS);
}

/**
 * Mock fixtures must not become stale as the real date advances. Only active
 * mock states are normalized; completed/cancelled history remains historical.
 */
export function mockBookingStatus(
  booking: Pick<Booking, "status" | "startsAt" | "endsAt">,
  serverTime: Date | string,
): Booking["status"] {
  const now = new Date(serverTime).getTime();
  const start = new Date(booking.startsAt).getTime();
  const end = new Date(booking.endsAt).getTime();
  if (!Number.isFinite(now) || !Number.isFinite(start) || !Number.isFinite(end)) return booking.status;
  if (booking.status === "confirmed" && start <= now) return end <= now ? "completed" : "in_progress";
  if (booking.status === "in_progress" && end <= now) return "completed";
  return booking.status;
}

/** Rebase a seeded record without overwriting its saved status or financial snapshots. */
export function rebaseBookingFixture(booking: Booking, serverTime: Date | string = scenarioNow()): Booking {
  const original = seedById.get(booking.id);
  if (!original) return booking;
  const days = fixtureShift(serverTime);
  const rebased: Booking = {
    ...booking,
    startsAt: shiftIso(original.startsAt, days),
    endsAt: shiftIso(original.endsAt, days),
    createdAt: shiftIso(original.createdAt, days),
  };
  return { ...rebased, status: mockBookingStatus(rebased, serverTime) };
}

/** Days between the seed anchor day (FIXTURE_TODAY) and the scenario's Tehran today. */
export function seedShiftDays(serverTime: Date | string = scenarioNow()): number {
  return fixtureShift(serverTime);
}

/** Shift a seeded ISO timestamp by the same rebasing applied to seed bookings. */
export function shiftSeedIso(iso: string, serverTime: Date | string = scenarioNow()): string {
  return shiftIso(iso, fixtureShift(serverTime));
}

/** The initial mock collection, relative to the scenario's current Tehran day. */
export function relativeSeedBookings(serverTime: Date | string = scenarioNow()): Booking[] {
  return seed.map((booking) => rebaseBookingFixture(booking, serverTime));
}
