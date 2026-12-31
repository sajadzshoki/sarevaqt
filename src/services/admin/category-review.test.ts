import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listNotifications } from "@/lib/notifications";
import { writeJson } from "@/mocks/store";
import { mockBusinessManagementService } from "@/services/management/mock";
import { mockBusinessService } from "@/services/business/mock";
import { mockDiscoveryService } from "@/services/discovery/mock";
import { mockAdminService } from "./mock";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};
const admin = { role: "admin", userId: "admin-1", cityId: "tehran", adminAuthenticated: true };
const owner = { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" };
const customer = { role: "customer", userId: "customer-ali", cityId: "tehran" };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
});

afterEach(() => { vi.unstubAllGlobals(); });

describe("approved category review", () => {
  it("keeps public data unchanged while pending, replaces a request, and lets admin approve", async () => {
    writeJson("session", owner);
    const before = await mockBusinessService.getBusinessDetail("aria-beauty");
    expect(before?.category).toBe("خدمات زیبایی و آرایشی");

    const pending = await mockBusinessManagementService.updateBusiness("aria-beauty", { category: "ورزش و تناسب‌اندام" });
    expect(pending.category).toBe("خدمات زیبایی و آرایشی");
    expect(pending.status).toBe("approved");
    expect(pending.categoryChange).toMatchObject({ status: "pending", requestedCategory: "ورزش و تناسب‌اندام" });

    writeJson("session", customer);
    const publicPending = await mockBusinessService.getBusinessDetail("aria-beauty");
    expect(publicPending?.category).toBe("خدمات زیبایی و آرایشی");
    expect(publicPending).not.toHaveProperty("categoryChange");
    expect(mockDiscoveryService.search({ cityId: "tehran" }).businesses.some((item) => item.id === "aria-beauty")).toBe(true);

    writeJson("session", owner);
    const replaced = await mockBusinessManagementService.updateBusiness("aria-beauty", { category: "سلامت و تغذیه" });
    expect(replaced.categoryChange).toMatchObject({ status: "pending", requestedCategory: "سلامت و تغذیه" });

    writeJson("session", admin);
    const notes = await mockAdminService.getNotifications();
    const note = notes.find((item) => item.kind === "business.category_change_requested" && item.categoryChangeStatus === "pending");
    expect(note?.toCategory).toBe("سلامت و تغذیه");
    expect(listNotifications("admin-1").some((item) => !item.read && item.kind === "business.category_change_requested")).toBe(true);

    const approved = await mockAdminService.approveCategoryChange(replaced.categoryChange!.id);
    expect(approved.category).toBe("سلامت و تغذیه");
    writeJson("session", customer);
    expect((await mockBusinessService.getBusinessDetail("aria-beauty"))?.category).toBe("سلامت و تغذیه");
  });

  it("rejects with a reason, keeps the old category, and refuses another owner", async () => {
    writeJson("session", owner);
    await mockBusinessManagementService.updateBusiness("aria-beauty", { name: "سالن آریای تازه" });
    const pending = await mockBusinessManagementService.updateBusiness("aria-beauty", { category: "ورزش و تناسب‌اندام" });
    expect(pending.name).toBe("سالن آریای تازه");
    expect(pending.status).toBe("approved");

    writeJson("session", customer);
    await expect(mockBusinessManagementService.updateBusiness("aria-beauty", { category: "ورزش و تناسب‌اندام" }))
      .rejects.toThrow("business:forbidden");

    writeJson("session", admin);
    await expect(async () => mockAdminService.rejectCategoryChange(pending.categoryChange!.id, "")).rejects.toThrow("admin:rejection_reason_required");
    await mockAdminService.rejectCategoryChange(pending.categoryChange!.id, "مدرک مرتبط نیست.");

    writeJson("session", owner);
    const manage = await mockBusinessManagementService.getBusiness("aria-beauty");
    expect(manage.category).toBe("خدمات زیبایی و آرایشی");
    expect(manage.categoryChange).toMatchObject({ status: "rejected", rejectionReason: "مدرک مرتبط نیست." });

    writeJson("session", customer);
    const publicDetail = await mockBusinessService.getBusinessDetail("aria-beauty");
    expect(publicDetail?.category).toBe("خدمات زیبایی و آرایشی");
    expect(publicDetail?.name).toBe("سالن آریای تازه");
  });

  it("counts only active services and rejects oversized price or duration", async () => {
    writeJson("session", owner);
    const created = await mockBusinessManagementService.saveService("aria-beauty", {
      name: "خدمت سقف",
      durationMinutes: 30,
      price: 100000,
    });
    const service = created.services.find((item) => item.name === "خدمت سقف");
    expect(service).toBeTruthy();
    const disabled = await mockBusinessManagementService.saveService("aria-beauty", {
      id: service!.id,
      name: "خدمت سقف",
      durationMinutes: 30,
      price: 100000,
      active: false,
    });
    expect(disabled.serviceCount).toBe(disabled.services.filter((item) => item.active !== false).length);
    await expect(mockBusinessManagementService.saveService("aria-beauty", {
      name: "مدت زیاد",
      durationMinutes: 1441,
      price: 1000,
    })).rejects.toThrow("business:invalid_service");
    await expect(mockBusinessManagementService.saveService("aria-beauty", {
      name: "قیمت زیاد",
      durationMinutes: 30,
      price: 1_000_000_001,
    })).rejects.toThrow("business:invalid_service");
  });
});
