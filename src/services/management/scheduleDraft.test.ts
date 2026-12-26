import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBusinessManagementService } from "./mock";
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
  writeJson("session", { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("scoped schedule drafts", () => {
  it("persists weekday and contained break drafts", async () => {
    const updated = await mockBusinessManagementService.saveScheduleDraft("aria-beauty", {
      rules: [{ weekday: 0, startMinute: 600, endMinute: 720, active: true }],
      breaks: [{ weekday: 0, startMinute: 630, endMinute: 660, active: true }],
    });
    expect(updated.scheduleRules).toEqual(expect.arrayContaining([
      expect.objectContaining({ weekday: 0, startMinute: 600, endMinute: 720, active: true }),
    ]));
    expect(updated.breaks).toEqual(expect.arrayContaining([
      expect.objectContaining({ weekday: 0, startMinute: 630, endMinute: 660, active: true }),
    ]));
  });

  it("replaces a staff schedule instead of unioning it with business hours", async () => {
    const business = await mockBusinessManagementService.getBusiness("aria-beauty");
    const staffId = business.staff?.[0]?.id;
    if (!staffId) throw new Error("expected a staff fixture");
    const updated = await mockBusinessManagementService.saveScheduleDraft("aria-beauty", {
      staffId,
      rules: [{ weekday: 1, startMinute: 540, endMinute: 600, active: true }],
      breaks: [],
    });
    const member = updated.staff?.find((item) => item.id === staffId);
    expect(member?.scheduleRules).toHaveLength(1);
    expect(member?.scheduleRules?.[0]).toMatchObject({ weekday: 1, startMinute: 540, endMinute: 600 });
    expect(member?.breaks).toEqual([]);
    expect(updated.scheduleRules?.some((rule) => !rule.staffId)).toBe(true);
  });

  it("rejects overlapping breaks without saving the draft", async () => {
    await expect(mockBusinessManagementService.saveScheduleDraft("aria-beauty", {
      rules: [{ weekday: 0, startMinute: 600, endMinute: 720, active: true }],
      breaks: [
        { weekday: 0, startMinute: 600, endMinute: 660, active: true },
        { weekday: 0, startMinute: 630, endMinute: 690, active: true },
      ],
    })).rejects.toThrow("business:invalid_break");
  });
});
