import { describe, expect, it } from "vitest";
import { filterAppointments } from "./appointmentFilters";
import type { Booking } from "@/types/models";

const booking = (id: string, businessId: string, startsAt: string) => ({ id, businessId, startsAt }) as Booking;
const now = new Date("2025-12-08T08:00:00+03:30");
const bookings = [
  booking("past", "aria-beauty", "2025-12-07T10:00:00+03:30"),
  booking("today", "aria-beauty", "2025-12-08T15:00:00+03:30"),
  booking("future", "auto-care", "2025-12-20T10:00:00+03:30"),
];
const categories = new Map([["aria-beauty", "salon"], ["auto-care", "car"]]);

describe("filterAppointments", () => {
  it("filters by preset around now", () => {
    const base = { dayKey: null, categoryId: null };
    expect(filterAppointments(bookings, { ...base, preset: "today" }, categories, now).map((b) => b.id)).toEqual(["today"]);
    expect(filterAppointments(bookings, { ...base, preset: "upcoming" }, categories, now).map((b) => b.id)).toEqual(["today", "future"]);
    expect(filterAppointments(bookings, { ...base, preset: "past" }, categories, now).map((b) => b.id)).toEqual(["past"]);
  });

  it("filters by exact Tehran day and category", () => {
    expect(filterAppointments(bookings, { preset: "all", dayKey: "2025-12-08", categoryId: null }, categories, now).map((b) => b.id)).toEqual(["today"]);
    expect(filterAppointments(bookings, { preset: "all", dayKey: null, categoryId: "car" }, categories, now).map((b) => b.id)).toEqual(["future"]);
  });
});
