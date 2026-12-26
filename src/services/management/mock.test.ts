import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBusinessManagementService } from "./mock";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { writeBookings } from "@/mocks/bookingStore";
import { writeBusinessMode } from "@/mocks/modeStore";
import { writeJson } from "@/mocks/store";
import type { Booking } from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const owner = { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" };
const staff = { role: "staff", userId: "staff-aria", cityId: "tehran", businessId: "aria-beauty" };

function booking(id: string, staffId?: string): Booking {
  return {
    id,
    businessId: "aria-beauty",
    staffId,
    startsAt: "2025-12-13T10:00:00+03:30",
    endsAt: "2025-12-13T11:00:00+03:30",
    status: "confirmed",
    source: "online",
  } as Booking;
}

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("business management mock", () => {
  it("persists owner edits and returns the complete business payload", async () => {
    writeJson("session", owner);
    writeBookings([booking("own", "staff-ali"), booking("other", "staff-maryam")]);
    const updated = await mockBusinessManagementService.updateBusiness("aria-beauty", { bookingHorizonDays: 2 });
    expect(updated.bookingHorizonDays).toBe(2);
    expect(findBusinessDetail("aria-beauty")?.bookingHorizonDays).toBe(2);
    const detail = await mockBusinessManagementService.getBusiness("aria-beauty");
    expect(detail.bookings?.map((item) => item.id).sort()).toEqual(["other", "own"]);
    expect(detail.staff).toHaveLength(2);
  });

  it("scopes staff reads and rejects cross-staff or owner writes", async () => {
    writeJson("session", staff);
    writeBookings([booking("own", "staff-ali"), booking("other", "staff-maryam"), booking("unassigned")]);
    writeJson("business-detail:aria-beauty", {
      scheduleRules: [
        { id: "shared", weekday: 0, startMinute: 600, endMinute: 1200, active: true },
        { id: "ali", staffId: "staff-ali", weekday: 0, startMinute: 600, endMinute: 700, active: true },
        { id: "maryam", staffId: "staff-maryam", weekday: 0, startMinute: 700, endMinute: 800, active: true },
      ],
    });
    const detail = await mockBusinessManagementService.getBusiness("aria-beauty");
    expect(detail.bookings?.map((item) => item.id)).toEqual(["own"]);
    expect(detail.staff?.map((item) => item.id)).toEqual(["staff-ali"]);
    expect(detail.scheduleRules?.map((item) => item.id)).toEqual(["shared", "ali"]);
    await expect(mockBusinessManagementService.saveSchedule("aria-beauty", {
      weekday: 0, startMinute: 600, endMinute: 700, staffId: "staff-maryam",
    })).rejects.toThrow("business:forbidden");
    await expect(mockBusinessManagementService.updateBusiness("aria-beauty", { name: "not allowed" }))
      .rejects.toThrow("business:forbidden");
    const own = await mockBusinessManagementService.saveSchedule("aria-beauty", {
      weekday: 0, startMinute: 600, endMinute: 710, staffId: "staff-ali",
    });
    expect(own.scheduleRules?.some((rule) => rule.staffId === "staff-ali" && rule.endMinute === 710)).toBe(true);
  });

  it("keeps showcase services optional and rejects missing showcase phone", async () => {
    writeJson("session", owner);
    writeBusinessMode("aria-beauty", "showcase");
    const created = await mockBusinessManagementService.saveService("aria-beauty", { name: "catalog" });
    const id = created.services.at(-1)?.id;
    expect(id).toBeDefined();
    await mockBusinessManagementService.saveService("aria-beauty", {
      id, name: "catalog", durationMinutes: 30, price: 1000, paymentMode: "none",
    });
    const cleared = await mockBusinessManagementService.saveService("aria-beauty", {
      id, name: "catalog", durationMinutes: null, price: null, paymentMode: "none",
    });
    expect(cleared.services.find((service) => service.id === id)).toMatchObject({ paymentMode: "none" });
    expect(cleared.services.find((service) => service.id === id)?.durationMinutes).toBeUndefined();
    expect(cleared.services.find((service) => service.id === id)?.price).toBeUndefined();
    await expect(mockBusinessManagementService.updateBusiness("aria-beauty", { phone: "" }))
      .rejects.toThrow("business:invalid_phone");
  });
});
