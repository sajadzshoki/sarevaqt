import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockDashboardService } from "./mock";
import { writeBookings } from "@/mocks/bookingStore";
import { writeJson } from "@/mocks/store";
import type { Booking } from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

function booking(id: string, staffId: string, status: Booking["status"] = "confirmed"): Booking {
  return {
    id,
    businessId: "aria-beauty",
    customerId: id,
    customerName: id === "own" ? "نوبت خودم" : "نوبت همکار دیگر",
    staffId,
    serviceId: "svc-nails",
    serviceIds: ["svc-nails"],
    items: [],
    startsAt: id === "own" ? "2025-12-10T10:30:00+03:30" : "2025-12-10T11:00:00+03:30",
    endsAt: "2025-12-10T11:15:00+03:30",
    status,
    source: "online",
    serviceName: "خدمات ناخن",
    businessName: "سالن زیبایی آریا",
    businessCoverUrl: "/cover.jpg",
    serviceSnapshot: { id: "svc-nails", name: "خدمات ناخن", durationMinutes: 45, price: 650000 },
    servicePrice: 650000,
    totalDurationMinutes: 45,
    totalPrice: 650000,
    depositAmount: 0,
    paidTotal: 0,
    balanceDueAtBusiness: 650000,
    createdAt: "2025-12-01T12:00:00+03:30",
    cancellationPolicy: { freeWindowHours: 6, depositRefundPercent: 0, noShowRefundPercent: 0 },
    commissionRate: 10,
  };
}

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeBookings([booking("own", "staff-ali"), booking("other", "staff-maryam", "completed")]);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("dashboard booking scope", () => {
  it("shows staff only their own appointments and keeps finance hidden", async () => {
    writeJson("session", { role: "staff", userId: "staff-aria", cityId: "tehran", businessId: "aria-beauty" });
    const data = await mockDashboardService.getDashboard();
    expect(data.latestAppointments.map((item) => item.id)).toEqual(["own"]);
    expect(data.today).toEqual({ total: 1, pending: 1, completed: 0, cancelled: 0 });
    expect(data.income).toMatchObject({ amount: 0, monthlySeries: [] });
  });

  it("uses the complete persisted collection for the business owner", async () => {
    writeJson("session", { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" });
    const data = await mockDashboardService.getDashboard();
    expect(data.latestAppointments.map((item) => item.id)).toEqual(["other", "own"]);
    expect(data.today).toEqual({ total: 2, pending: 1, completed: 1, cancelled: 0 });
  });

  it("derives owner income and the chart from the booking ledger", async () => {
    writeJson("session", { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" });
    writeBookings([{
      ...booking("paid", "staff-ali"),
      depositAmount: 100000,
      paidTotal: 100000,
    }]);
    const data = await mockDashboardService.getDashboard();
    expect(data.income.amount).toBe(90000);
    expect(data.income.monthlySeries.at(-1)).toBe(90000);
  });

  it("rejects customer and unsigned management dashboard reads", () => {
    writeJson("session", { role: "customer", userId: "customer-ali", cityId: "tehran" });
    expect(() => mockDashboardService.getDashboard()).toThrow("dashboard:forbidden");
    writeJson("session", { role: "guest", userId: null, cityId: "tehran" });
    expect(() => mockDashboardService.getDashboard()).toThrow("dashboard:forbidden");
  });
});
