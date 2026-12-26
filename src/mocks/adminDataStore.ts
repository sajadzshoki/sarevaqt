import { generatedBookings } from "./adminDataset";
import { readBookings } from "./bookingStore";
import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import type { AdminActivityEntry, Booking } from "@/types/models";

/** Generated bookings are an admin fixture overlay; legacy stored bookings keep their order. */
export function readAdminBookings(): Booking[] {
  const stored = readBookings();
  const overrides = readJson<Booking[]>("adminBookingOverrides", []);
  const storedIds = new Set(stored.map((booking) => booking.id));
  const generated = generatedBookings()
    .map((booking) => overrides.find((item) => item.id === booking.id) ?? booking)
    .filter((booking) => !storedIds.has(booking.id));
  return [...stored, ...generated];
}

export function writeAdminBookingOverride(booking: Booking): void {
  const overrides = readJson<Booking[]>("adminBookingOverrides", []);
  const index = overrides.findIndex((item) => item.id === booking.id);
  const next = index >= 0
    ? overrides.map((item) => item.id === booking.id ? booking : item)
    : [...overrides, booking];
  writeJson("adminBookingOverrides", next);
}

export function readAdminActivity(): AdminActivityEntry[] {
  return readJson<AdminActivityEntry[]>("adminActivity", []);
}

export function appendAdminActivity(entry: Omit<AdminActivityEntry, "id" | "createdAt">): AdminActivityEntry {
  const activity: AdminActivityEntry = {
    ...entry,
    id: `activity-${Date.now()}-${readAdminActivity().length + 1}`,
    createdAt: scenarioNow().toISOString(),
  };
  writeJson("adminActivity", [...readAdminActivity(), activity].slice(-500));
  return activity;
}
