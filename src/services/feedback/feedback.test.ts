import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readAdminActivity } from "@/mocks/adminDataStore";
import { readFeedbackItems } from "@/mocks/feedbackStore";
import { writeJson } from "@/mocks/store";
import { mockAdminService } from "@/services/admin/mock";
import { apiFeedbackService } from "./api";
import { mockFeedbackService } from "./mock";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};
const customer = { role: "customer", userId: "customer-ali", cityId: "tehran", citySelected: true, phone: "09120000001", name: "علی مشتری" };
const admin = { role: "admin", userId: "admin-1", cityId: "tehran", adminAuthenticated: true, phone: "09120000004", name: "مدیر" };

beforeEach(() => {
  values.clear(); vi.stubGlobal("localStorage", storage); writeJson("now", "2026-01-10T09:00:00.000Z"); writeJson("session", customer);
});
afterEach(() => { vi.unstubAllGlobals(); });

describe("feedback service", () => {
  it("requires a signed-in user", () => {
    writeJson("session", { role: "guest", userId: null, cityId: "tehran" });
    expect(() => mockFeedbackService.listCategories()).toThrow("feedback:login_required");
  });

  it("creates a new item without exposing an internal note", async () => {
    const item = await mockFeedbackService.create({ categoryId: "problem", description: "مشکل آزمایشی" });
    expect(item).toMatchObject({ userId: "customer-ali", categoryId: "problem", status: "new" });
    expect(item).not.toHaveProperty("internalNote");
    expect(readFeedbackItems().find((entry) => entry.id === item.id)?.description).toBe("مشکل آزمایشی");
  });

  it("omits internal notes from the API customer projection", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({
      id: "feedback-api", userId: "customer-ali", userName: "علی مشتری", userPhone: "09120000001",
      categoryId: "problem", description: "بازخورد", status: "new", internalNote: "فقط ادمین", createdAt: "2026-01-10T09:00:00.000Z", updatedAt: "2026-01-10T09:00:00.000Z",
    }) }));
    const item = await apiFeedbackService.create({ categoryId: "problem", description: "بازخورد" });
    expect(item).not.toHaveProperty("internalNote");
  });

  it("lets admin update status/note and records activity", async () => {
    const item = await mockFeedbackService.create({ categoryId: "suggestion", description: "پیشنهاد آزمایشی" });
    writeJson("session", admin);
    const updated = await mockAdminService.updateFeedback(item.id, { status: "reviewed", internalNote: "یادداشت داخلی" });
    expect(updated).toMatchObject({ status: "reviewed", internalNote: "یادداشت داخلی" });
    expect(readAdminActivity().some((entry) => entry.section === "feedback" && entry.subjectId === item.id)).toBe(true);
  });

  it("edits feedback categories through the admin service", async () => {
    writeJson("session", admin);
    const categories = await mockAdminService.saveFeedbackCategory({ id: "problem", name: "گزارش مشکل", active: false });
    expect(categories.find((category) => category.id === "problem")).toMatchObject({ name: "گزارش مشکل", active: false });
    expect(readAdminActivity().some((entry) => entry.action === "feedbackCategory.updated")).toBe(true);
  });
});
