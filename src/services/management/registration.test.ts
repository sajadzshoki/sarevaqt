import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBusinessManagementService } from "./mock";
import { mockAdminService } from "@/services/admin/mock";
import { scopeBusinessPayload } from "@/lib/businessAccess";
import { projectBusinessPrivacy } from "@/lib/businessPrivacy";
import { canBookBusiness } from "@/lib/businessStatus";
import { readJson, writeJson } from "@/mocks/store";
import type { BusinessDetail, Session } from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const customer: Session = { role: "customer", userId: "customer-ali", cityId: "tehran", neighborhoodId: null, citySelected: true, phone: "09120000001" };
const admin: Session = { role: "admin", userId: "admin-1", cityId: "tehran", neighborhoodId: null, adminAuthenticated: true };
const input = {
  name: "کسب‌وکار آزمایشی",
  category: "ورزش",
  address: "تهران، خیابان آزمایش",
  phone: "09121234567",
  logoUrl: "data:image/png;base64,logo",
  provinceId: "province-tehran",
  cityId: "tehran",
  neighborhoodId: "tehran-central",
  mapPin: "پین آزمایش",
  lat: 35.7,
  lng: 51.4,
  gallery: { coverUrl: "data:image/png;base64,AA==", images: ["data:image/png;base64,AA=="] },
  documents: [{ kind: "license" as const, name: "license.png", dataUrl: "data:image/png;base64,AA==" }],
};

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2026-12-24T09:00:00+03:30");
  writeJson("bookings", []);
  writeJson("ledger", []);
});

afterEach(() => vi.unstubAllGlobals());

describe("business registration and approval", () => {
  it("creates a pending owner business and keeps booking disabled until operational data exists", async () => {
    writeJson("session", customer);
    const created = await mockBusinessManagementService.createBusiness(input);
    expect(created).toMatchObject({ status: "pending", ownerId: "customer-ali", logoUrl: input.logoUrl });
    expect(created.documents).toHaveLength(1);
    expect(readJson<Partial<Session>>("session", {}).role).toBe("business");
    expect(readJson<Partial<Session>>("session", {}).businessId).toBe(created.id);
    expect(canBookBusiness(created)).toBe(false);

    writeJson("session", admin);
    await mockAdminService.updateBusiness(created.id, { status: "rejected", rejectionReason: "مدارک ناقص است." });
    writeJson("session", { ...customer, role: "business", businessId: created.id });
    const rejected = await mockBusinessManagementService.getBusiness(created.id);
    expect(rejected.rejectionReason).toBe("مدارک ناقص است.");
    const resubmitted = await mockBusinessManagementService.updateBusiness(created.id, { resubmit: true });
    expect(resubmitted).toMatchObject({ status: "pending", rejectionReason: undefined });

    writeJson("session", admin);
    await mockAdminService.updateBusiness(created.id, { status: "approved" });
    writeJson("session", { ...customer, role: "business", businessId: created.id });
    const approved = await mockBusinessManagementService.getBusiness(created.id);
    expect(canBookBusiness(approved)).toBe(false);
    await mockBusinessManagementService.saveService(created.id, { name: "خدمت آزمایشی", durationMinutes: 30, price: 100000 });
    await mockBusinessManagementService.saveSchedule(created.id, { weekday: 0, startMinute: 600, endMinute: 1200, active: true });
    const operational = await mockBusinessManagementService.getBusiness(created.id);
    expect(canBookBusiness(operational)).toBe(true);
  });

  it("enforces the admin document setting only for registration and resubmission", async () => {
    writeJson("session", admin);
    await mockAdminService.updatePolicy({ businessDocumentRequired: true });
    writeJson("session", customer);
    await expect(mockBusinessManagementService.createBusiness({ ...input, documents: [] })).rejects.toThrow("business:document_required");
    const created = await mockBusinessManagementService.createBusiness(input);
    expect(created.documents).toHaveLength(1);

    writeJson("session", admin);
    await mockAdminService.updateBusiness(created.id, { status: "rejected", rejectionReason: "بازبینی" });
    writeJson("session", { ...customer, role: "business", businessId: created.id });
    // Ordinary rejected edits remain possible; explicit resubmission still requires documents.
    await mockBusinessManagementService.updateBusiness(created.id, { name: "نام ویرایش‌شده" });
    await expect(mockBusinessManagementService.updateBusiness(created.id, {
      documents: [],
      resubmit: true,
    })).rejects.toThrow("business:document_required");
  });

  it("projects registration documents only to the owner and authenticated admin", async () => {
    writeJson("session", customer);
    const created = await mockBusinessManagementService.createBusiness(input);
    const staff: Session = { role: "staff", userId: "staff-test", cityId: "tehran", neighborhoodId: null, businessId: created.id };
    const staffDetail: BusinessDetail = {
      ...created,
      staff: [{ id: "staff-test", businessId: created.id, userId: "staff-test", name: "همکار", active: true }],
    };
    const staffPayload = scopeBusinessPayload(staffDetail, staff);
    expect(staffPayload).not.toHaveProperty("documents");
    const publicPayload = projectBusinessPrivacy(created, customer, []);
    expect(publicPayload).not.toHaveProperty("documents");
    writeJson("session", { ...customer, role: "business", businessId: created.id });
    const ownerPayload = await mockBusinessManagementService.getBusiness(created.id);
    expect(ownerPayload.documents).toHaveLength(1);
  });
});
