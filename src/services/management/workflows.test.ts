import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBusinessManagementService } from "./mock";
import { readBookings, writeBookings } from "@/mocks/bookingStore";
import { readBusinessCustomers } from "@/mocks/reviewStore";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readLedgerEntries } from "@/mocks/ledgerStore";
import { readJson, writeJson } from "@/mocks/store";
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

function booking(patch: Partial<Booking> = {}): Booking {
  return {
    id: "workflow-booking",
    businessId: "aria-beauty",
    customerId: "customer-ali",
    customerName: "علی مشتری",
    customerPhone: "09120000001",
    staffId: "staff-ali",
    serviceId: "svc-haircut",
    serviceIds: ["svc-haircut"],
    items: [],
    startsAt: "2025-12-10T10:00:00+03:30",
    endsAt: "2025-12-10T11:00:00+03:30",
    status: "confirmed",
    source: "online",
    serviceName: "کوتاهی و براشینگ",
    businessName: "سالن زیبایی آریا",
    businessCoverUrl: "/cover.jpg",
    serviceSnapshot: { id: "svc-haircut", name: "کوتاهی و براشینگ", durationMinutes: 60, price: 900000 },
    servicePrice: 900000,
    totalDurationMinutes: 60,
    totalPrice: 900000,
    depositAmount: 100000,
    paidTotal: 100000,
    balanceDueAtBusiness: 800000,
    createdAt: "2025-12-01T12:00:00+03:30",
    cancellationPolicy: { freeWindowHours: 6, depositRefundPercent: 20, noShowRefundPercent: 25 },
    commissionRate: 10,
    ...patch,
  };
}

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("phase 5(b) management workflows", () => {
  it("scopes staff appointments and rejects cross-staff transitions", async () => {
    writeJson("session", staff);
    writeBookings([
      booking({ id: "own" }),
      booking({ id: "other", staffId: "staff-maryam" }),
    ]);
    const appointments = await mockBusinessManagementService.getAppointments("aria-beauty");
    expect(appointments.map((item) => item.id)).toEqual(["own"]);
    await expect(mockBusinessManagementService.updateBookingStatus("aria-beauty", "other", "in_progress"))
      .rejects.toThrow("booking:forbidden");
  });

  it("writes no-show refunds and proportional commission reversals", async () => {
    writeJson("session", owner);
    writeJson("now", "2025-12-10T11:00:00+03:30");
    writeBookings([booking()]);
    const updated = await mockBusinessManagementService.updateBookingStatus("aria-beauty", booking().id, "no_show");
    expect(updated).toMatchObject({ status: "no_show", refundedAmount: 25000 });
    const entries = readLedgerEntries().filter((entry) => entry.bookingId === updated.id && entry.id.includes(":refund:"));
    expect(entries.map((entry) => [entry.type, entry.amount])).toEqual([
      ["refund", -25000],
      ["commission_reversal", 2500],
      ["business_share", -22500],
    ]);
  });

  it("uses the same overlap rule for manual booking and persists phone customers", async () => {
    writeJson("session", staff);
    writeBookings([]);
    const input = {
      customerName: "مشتری تلفنی",
      customerPhone: "09121111111",
      serviceIds: ["svc-nails"],
      startsAt: "2025-12-13T12:00:00+03:30",
      staffId: "staff-ali",
    };
    const created = await mockBusinessManagementService.createManualBooking("aria-beauty", input);
    expect(created).toMatchObject({ source: "manual", status: "confirmed", startsAt: input.startsAt });
    expect(readBusinessCustomers().some((customer) => customer.businessId === "aria-beauty" && customer.phone === input.customerPhone)).toBe(true);
    await expect(mockBusinessManagementService.createManualBooking("aria-beauty", { ...input, customerName: "دیگری" }))
      .rejects.toThrow("booking:slot_unavailable");
    await expect(mockBusinessManagementService.createManualBooking("aria-beauty", { ...input, staffId: undefined }))
      .rejects.toThrow("business:forbidden");
  });

  it("refunds 100% for business cancellation and keeps customer records idempotent", async () => {
    writeJson("session", owner);
    writeBookings([booking()]);
    const cancelled = await mockBusinessManagementService.updateBookingStatus("aria-beauty", booking().id, "cancelled");
    expect(cancelled).toMatchObject({ status: "cancelled", cancelledBy: "business", refundedAmount: 100000 });
    const first = await mockBusinessManagementService.addCustomer("aria-beauty", { phone: "09121111111" });
    const second = await mockBusinessManagementService.addCustomer("aria-beauty", { phone: "09121111111" });
    expect(second.id).toBe(first.id);
    expect(readBookings().some((item) => item.id === booking().id)).toBe(true);
  });

  it("creates a real owner business with a complete active location and persists the session", async () => {
    writeJson("session", { role: "business", userId: "new-owner", cityId: "tehran", businessId: null });
    const created = await mockBusinessManagementService.createBusiness({
      name: "کسب‌وکار جدید",
      category: "خدمات زیبایی و آرایشی",
      address: "تهران، خیابان آزمایش",
      phone: "09121234567",
      provinceId: "province-tehran",
      cityId: "tehran",
      neighborhoodId: "tehran-central",
      mapPin: "پین کسب‌وکار جدید",
      lat: 35.7,
      lng: 51.4,
    });
    expect(created).toMatchObject({ ownerId: "new-owner", cityId: "tehran", neighborhoodId: "tehran-central" });
    expect(findBusinessDetail(created.id)?.name).toBe("کسب‌وکار جدید");
    expect(readJson<{ businessId?: string }>("session", {}).businessId).toBe(created.id);
    const updated = await mockBusinessManagementService.updateBusiness(created.id, {
      neighborhoodId: "tehran-north",
      mapPin: "پین به‌روز",
    });
    expect(updated).toMatchObject({ neighborhoodId: "tehran-north", mapPin: "پین به‌روز" });
    await expect(mockBusinessManagementService.updateBusiness(created.id, { cityId: "shiraz" }))
      .rejects.toThrow("business:invalid_location");
  });
});
