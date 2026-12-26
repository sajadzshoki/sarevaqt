import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readAdminActivity } from "@/mocks/adminDataStore";
import { writeJson } from "@/mocks/store";
import { mockDiscoveryService } from "@/services/discovery/mock";
import { mockHomeService } from "@/services/home/mock";
import { mockAdminService } from "./mock";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};
const admin = { role: "admin", userId: "admin-1", cityId: "tehran", adminAuthenticated: true, phone: "09120000004", name: "مدیر" };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("session", admin);
});
afterEach(() => { vi.unstubAllGlobals(); });

describe("category presentation and admin controls", () => {
  it("seeds ordered project artwork and keeps hidden categories available to Search", async () => {
    const home = await mockHomeService.getHome("tehran");
    expect(home.categories.length).toBeGreaterThan(5);
    expect(home.categories[0]?.id).toBe("all");
    expect(home.categories.every((category) => Boolean(category.imageUrl))).toBe(true);
    expect(home.categories.some((category) => category.id === "auto-care")).toBe(false);
    const discovery = mockDiscoveryService.search({ cityId: "tehran" });
    expect(discovery.categories.some((category) => category.id === "auto-care")).toBe(true);
    const all = mockDiscoveryService.search({ cityId: "tehran", categoryId: "all" });
    const unfiltered = mockDiscoveryService.search({ cityId: "tehran" });
    expect(all.businesses.map((business) => business.id)).toEqual(unfiltered.businesses.map((business) => business.id));
  });

  it("persists sort order and Home visibility and records the admin write", async () => {
    const categories = await mockAdminService.saveCategory({
      id: "barber", name: "آرایشگاه", icon: "scissors", sortOrder: 0, showOnHome: true,
    });
    expect(categories.find((category) => category.id === "barber")).toMatchObject({ sortOrder: 0, showOnHome: true });
    const home = await mockHomeService.getHome("tehran");
    expect(home.categories[1]?.id).toBe("barber");
    expect(readAdminActivity().some((entry) => entry.section === "categories" && entry.action === "category.updated" && entry.subjectId === "barber")).toBe(true);

    await mockAdminService.saveCategory({ id: "sport", name: "ورزش", icon: "barbell", showOnHome: false });
    const hiddenHome = await mockHomeService.getHome("tehran");
    expect(hiddenHome.categories.some((category) => category.id === "sport")).toBe(false);
    expect(mockDiscoveryService.search({ cityId: "tehran" }).categories.some((category) => category.id === "sport")).toBe(true);
  });

  it("rejects invalid sort order without writing a category", () => {
    expect(() => mockAdminService.saveCategory({ name: "دستهٔ نامعتبر", icon: "grid", sortOrder: -1 })).toThrow("admin:invalid_category");
  });
});
