import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBusinessService } from "@/services/business/mock";
import { mockAdminService } from "@/services/admin/mock";
import { mockHomeService } from "@/services/home/mock";
import { guestSession } from "@/services/session/defaults";
import { writeJson } from "@/mocks/store";
import { saveMockAccount } from "@/mocks/authAccounts";
import type { Session } from "@/types/models";
import { mockBusinessManagementService } from "./mock";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const owner: Session = {
  role: "business",
  userId: "owner-aria",
  businessId: "aria-beauty",
  cityId: "tehran",
  neighborhoodId: null,
};
const admin: Session = {
  role: "admin",
  userId: "admin-1",
  adminAuthenticated: true,
  cityId: "tehran",
  neighborhoodId: null,
};

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
});

afterEach(() => vi.unstubAllGlobals());

describe("business logo persistence and public projection", () => {
  it("updates and clears an owner logo without leaking private contact fields", async () => {
    const logoUrl = "data:image/png;base64,logo";
    writeJson("session", owner);
    const updated = await mockBusinessManagementService.updateBusiness("aria-beauty", { logoUrl });
    expect(updated.logoUrl).toBe(logoUrl);
    const home = await mockHomeService.getHome("tehran");
    expect(home.nearbyBusinesses.find((item) => item.id === "aria-beauty")?.logoUrl).toBe(logoUrl);

    writeJson("session", guestSession());
    const publicDetail = await mockBusinessService.getBusinessDetail("aria-beauty");
    expect(publicDetail?.logoUrl).toBe(logoUrl);
    expect(publicDetail).not.toHaveProperty("phone");
    expect(publicDetail).not.toHaveProperty("addressText");

    writeJson("session", owner);
    const cleared = await mockBusinessManagementService.updateBusiness("aria-beauty", { logoUrl: null });
    expect(cleared.logoUrl).toBeNull();
    const homeAfterClear = await mockHomeService.getHome("tehran");
    expect(homeAfterClear.nearbyBusinesses.find((item) => item.id === "aria-beauty")?.logoUrl).toBeUndefined();
  });

  it("allows an authenticated admin to change the logo without changing approval", async () => {
    writeJson("session", admin);
    const updated = await mockAdminService.updateBusiness("aria-beauty", {
      logoUrl: "/media/businesses/sportlife-logo.png",
    });
    expect(updated).toMatchObject({
      logoUrl: "/media/businesses/sportlife-logo.png",
      status: "approved",
    });
  });

  it("propagates logos on create and preserves omitted updates", async () => {
    const customer: Session = {
      role: "customer",
      userId: "customer-logo",
      cityId: "tehran",
      neighborhoodId: null,
      phone: "09121234567",
    };
    const input = {
      name: "کسب‌وکار لوگوی آزمایشی",
      category: "ورزش",
      address: "تهران، خیابان آزمایش",
      phone: "09121234567",
      provinceId: "province-tehran",
      cityId: "tehran",
      neighborhoodId: "tehran-central",
      mapPin: "پین آزمایش",
      lat: 35.7,
      lng: 51.4,
    };
    writeJson("session", customer);
    const createdOwner = await mockBusinessManagementService.createBusiness({
      ...input,
      logoUrl: "data:image/png;base64,owner-logo",
    });
    expect(createdOwner.logoUrl).toBe("data:image/png;base64,owner-logo");
    const preserved = await mockBusinessManagementService.updateBusiness(createdOwner.id, { name: "نام بدون تغییر لوگو" });
    expect(preserved.logoUrl).toBe("data:image/png;base64,owner-logo");

    saveMockAccount({
      id: "owner-admin-logo",
      name: "صاحب لوگوی ادمین",
      role: "business",
      cityId: "tehran",
      phone: "09121234568",
    });
    writeJson("session", admin);
    const createdAdmin = await mockAdminService.createBusiness({
      ...input,
      ownerId: "owner-admin-logo",
      logoUrl: "/media/businesses/autocare-logo.png",
    });
    expect(createdAdmin.logoUrl).toBe("/media/businesses/autocare-logo.png");
    const cleared = await mockAdminService.updateBusiness(createdAdmin.id, { logoUrl: null });
    expect(cleared.logoUrl).toBeNull();
  });
});
