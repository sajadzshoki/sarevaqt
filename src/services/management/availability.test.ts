import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBusinessManagementService } from "./mock";
import { mockBookingService } from "@/services/booking/mock";
import { readBookings, writeBookings } from "@/mocks/bookingStore";
import { writeJson } from "@/mocks/store";
import { affectedBookingsForSchedule } from "@/lib/bookingOperations";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};
const owner = { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" };
const customer = { role: "customer", userId: "customer-ali", cityId: "tehran", neighborhoodId: null };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeJson("session", owner);
  writeJson("ledger", []);
  writeBookings([]);
});

afterEach(() => { vi.unstubAllGlobals(); });

describe("group A management schedule safeguards", () => {
  it("serializes simultaneous manual bookings for the same resource", async () => {
    const input = {
      customerName: "مشتری تلفنی",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
      staffId: "staff-ali",
    };
    const results = await Promise.allSettled([
      mockBusinessManagementService.createManualBooking("aria-beauty", input),
      mockBusinessManagementService.createManualBooking("aria-beauty", input),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    expect(readBookings()).toHaveLength(1);
  });

  it("persists valid breaks and rejects overlapping or out-of-hours breaks", async () => {
    const updated = await mockBusinessManagementService.updateBusiness("aria-beauty", {
      breaks: [{ weekday: 0, startMinute: 720, endMinute: 840, active: true }],
    });
    expect(updated.breaks).toHaveLength(1);
    await expect(mockBusinessManagementService.updateBusiness("aria-beauty", {
      breaks: [
        { weekday: 0, startMinute: 720, endMinute: 840 },
        { weekday: 0, startMinute: 800, endMinute: 900 },
      ],
    })).rejects.toThrow("business:invalid_break");
    await expect(mockBusinessManagementService.updateBusiness("aria-beauty", {
      breaks: [{ weekday: 0, startMinute: 570, endMinute: 600 }],
    })).rejects.toThrow("business:invalid_break");
  });

  it("persists a defined staff schedule and its contained breaks", async () => {
    const updated = await mockBusinessManagementService.saveStaff("aria-beauty", {
      id: "staff-ali",
      name: "علی رضایی",
      serviceIds: ["svc-haircut"],
      scheduleRules: [{ weekday: 0, startMinute: 720, endMinute: 840, active: true }],
      breaks: [{ weekday: 0, startMinute: 780, endMinute: 800, active: true }],
    });
    const ali = updated.staff?.find((staff) => staff.id === "staff-ali");
    expect(ali?.scheduleRules?.[0]).toMatchObject({ staffId: "staff-ali", startMinute: 720, endMinute: 840 });
    expect(ali?.breaks?.[0]).toMatchObject({ startMinute: 780, endMinute: 800 });
  });

  it("reports affected saved bookings without cancelling or rewriting them", async () => {
    writeJson("session", customer);
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
      staffId: "staff-ali",
    });
    await mockBookingService.pay(created.id);
    writeJson("session", owner);
    const updated = await mockBusinessManagementService.saveSchedule("aria-beauty", {
      id: "schedule-saturday",
      weekday: 0,
      startMinute: 600,
      endMinute: 1200,
      active: false,
    });
    const appointments = await mockBusinessManagementService.getAppointments("aria-beauty");
    expect(affectedBookingsForSchedule(updated, appointments, updated.serverTime!).map((booking) => booking.id))
      .toContain(created.id);
    expect(readBookings().find((booking) => booking.id === created.id)).toMatchObject({
      status: "confirmed",
      startsAt: created.startsAt,
    });
  });
});

describe("group A duration impact", () => {
  it("shows duration-affected bookings without changing their saved snapshots", async () => {
    writeJson("session", customer);
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
      staffId: "staff-ali",
    });
    await mockBookingService.pay(created.id);
    writeJson("session", owner);
    const updated = await mockBusinessManagementService.saveService("aria-beauty", {
      id: "svc-haircut",
      name: "کوتاهی و براشینگ",
      durationMinutes: 601,
      price: 900000,
      paymentMode: "deposit",
      depositKind: "fixed",
      depositValue: 100000,
      active: true,
    });
    const appointments = await mockBusinessManagementService.getAppointments("aria-beauty");
    expect(affectedBookingsForSchedule(updated, appointments, updated.serverTime!).map((booking) => booking.id))
      .toContain(created.id);
    expect(readBookings().find((booking) => booking.id === created.id)).toMatchObject({
      status: "confirmed",
      totalDurationMinutes: 60,
    });
  });
});
