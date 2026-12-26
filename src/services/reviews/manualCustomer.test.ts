import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockReviewService } from "./mock";
import { mockBusinessManagementService } from "@/services/management/mock";
import { writeBusinessMode } from "@/mocks/modeStore";
import { writeJson } from "@/mocks/store";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeBusinessMode("aria-beauty", "showcase");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("manual customer review eligibility", () => {
  it("allows a phone-added showcase customer after normalized phone matching", async () => {
    writeJson("session", { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" });
    await mockBusinessManagementService.addCustomer("aria-beauty", { phone: "0912-0000001" });
    writeJson("session", { role: "customer", userId: "customer-ali", cityId: "tehran", phone: "09120000001" });
    const review = await mockReviewService.create({
      businessId: "aria-beauty",
      rating: 5,
      text: "نظر مشتری دستی",
      source: "manual_customer",
    });
    expect(review).toMatchObject({ businessId: "aria-beauty", source: "manual_customer", customerId: "customer-ali" });
  });
});
