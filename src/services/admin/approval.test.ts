import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readAdminActivity } from "@/mocks/adminDataStore";
import { writeBookings } from "@/mocks/bookingStore";
import { writeJson } from "@/mocks/store";
import { listNotifications, notificationText } from "@/lib/notifications";
import { mockBookingService } from "@/services/booking/mock";
import { mockBusinessManagementService } from "@/services/management/mock";
import { mockBusinessService } from "@/services/business/mock";
import { mockDiscoveryService } from "@/services/discovery/mock";
import { mockHomeService } from "@/services/home/mock";
import { mockAdminService } from "./mock";
import type { BusinessStatus } from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};
const admin = { role: "admin", userId: "admin-1", cityId: "tehran", adminAuthenticated: true };
const customer = { role: "customer", userId: "customer-ali", cityId: "tehran" };
const owner = { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeJson("session", admin);
  writeBookings([]);
  writeJson("ledger", []);
});

afterEach(() => { vi.unstubAllGlobals(); });

async function setStatus(status: BusinessStatus) {
  return mockAdminService.updateBusiness("aria-beauty", {
    status,
    ...(status === "rejected" ? { rejectionReason: "مدارک نیاز به بازبینی دارد." } : {}),
  });
}

describe("business approval visibility and booking invariants", () => {
  it.each(["pending", "rejected", "suspended"] as const)("hides %s businesses from customers and blocks booking", async (status) => {
    await setStatus(status);
    writeJson("session", customer);
    expect(await mockBusinessService.getBusinessDetail("aria-beauty")).toBeNull();
    expect(mockDiscoveryService.search({ cityId: "tehran" }).businesses.some((item) => item.id === "aria-beauty")).toBe(false);
    const home = await mockHomeService.getHome("tehran");
    expect(home.nearbyBusinesses.some((item) => item.id === "aria-beauty")).toBe(false);
    await expect(mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    })).rejects.toThrow("booking:not_available");
    await expect(mockBookingService.getSlots({ businessId: "aria-beauty", serviceId: "svc-haircut", date: "2025-12-13" })).resolves.toEqual([]);
    const availability = await mockBookingService.getAvailability({ businessId: "aria-beauty", serviceIds: ["svc-haircut"], date: "2025-12-13" });
    expect(availability.slots).toEqual([]);

    writeJson("session", owner);
    expect(await mockBusinessService.getBusinessDetail("aria-beauty")).toMatchObject({ id: "aria-beauty", status });
    await expect(mockBusinessManagementService.createManualBooking("aria-beauty", {
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
      customerName: "مشتری آزمایشی",
    })).rejects.toThrow("booking:not_available");
  });

  it("keeps approved businesses visible and bookable", async () => {
    await setStatus("approved");
    writeJson("session", customer);
    expect(await mockBusinessService.getBusinessDetail("aria-beauty")).toMatchObject({ id: "aria-beauty" });
    expect(await mockBusinessService.getBusinessDetail("aria-beauty")).not.toHaveProperty("status");
    expect(mockDiscoveryService.search({ cityId: "tehran" }).businesses.some((item) => item.id === "aria-beauty")).toBe(true);
    const home = await mockHomeService.getHome("tehran");
    expect(home.nearbyBusinesses.some((item) => item.id === "aria-beauty")).toBe(true);
    const availability = await mockBookingService.getAvailability({ businessId: "aria-beauty", serviceIds: ["svc-haircut"], date: "2025-12-13" });
    expect(availability.slots.length).toBeGreaterThan(0);
    await expect(mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    })).resolves.toMatchObject({ businessId: "aria-beauty", status: "checkout" });

    writeJson("session", owner);
    const manual = await mockBusinessManagementService.createManualBooking("aria-beauty", {
      serviceIds: ["svc-nails"],
      startsAt: "2025-12-13T10:00:00+03:30",
      customerName: "مشتری آزمایشی",
    });
    expect(manual).toMatchObject({ businessId: "aria-beauty", source: "manual", status: "confirmed" });
  });
});

describe("admin approval decisions", () => {
  it("creates an approved business with an unassigned owner and logs the decision", async () => {
    const users = await mockAdminService.getUsers();
    const ownerAccount = users.find((user) => user.id === "admin-owner-prospect-01");
    expect(ownerAccount).toBeDefined();
    const created = await mockAdminService.createBusiness({
      name: "کسب‌وکار آزمایشی مدیر",
      category: "خدمات آزمایشی",
      ownerId: ownerAccount!.id,
      address: "تهران، آدرس آزمایشی",
      provinceId: "province-tehran",
      cityId: "tehran",
      neighborhoodId: "tehran-central",
      mapPin: "تهران، آدرس آزمایشی",
      lat: 35.7,
      lng: 51.4,
    });
    expect(created).toMatchObject({ status: "approved", ownerId: ownerAccount!.id });
    expect(listNotifications(ownerAccount!.id).some((item) => item.kind === "business.status_changed" && item.businessStatus === "approved")).toBe(true);
    expect(readAdminActivity().some((item) => item.subjectId === created.id && item.action === "business.approved")).toBe(true);
  });

  it("requires a rejection reason and notifies the owner", async () => {
    await expect(async () => mockAdminService.updateBusiness("aria-beauty", { status: "rejected" })).rejects.toThrow("admin:rejection_reason_required");
    const updated = await mockAdminService.updateBusiness("aria-beauty", { status: "rejected", rejectionReason: "اطلاعات ناقص است." });
    expect(updated.rejectionReason).toBe("اطلاعات ناقص است.");
    const notification = listNotifications("owner-aria").find((item) => item.kind === "business.status_changed");
    expect(notification).toMatchObject({ businessStatus: "rejected", reason: "اطلاعات ناقص است." });
    const text = notificationText(notification!);
    expect(text.title).toBe("وضعیت کسب‌وکار");
    expect(text.description).toContain("رد شده");
    expect(text.description).toContain("اطلاعات ناقص است.");
    expect(readAdminActivity().some((item) => item.subjectId === "aria-beauty" && item.action === "business.rejected")).toBe(true);
  });
});
