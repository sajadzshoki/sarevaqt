import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockCampaignService } from "./mock";
import { readCampaignRedemptions, readCampaigns, writeCampaignRedemptions, writeCampaigns } from "@/mocks/campaignStore";
import { writeJson } from "@/mocks/store";
import { firstNCustomerIds } from "@/lib/campaigns";
import { listMockAccounts, saveMockAccount } from "@/mocks/authAccounts";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const admin = { role: "admin", userId: "admin-1", cityId: "tehran", adminAuthenticated: true };
const customer = { role: "customer", userId: "customer-ali", cityId: "tehran" };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeJson("session", admin);
  writeCampaigns([]);
  writeCampaignRedemptions([]);
  writeJson("authAccounts", [
    { id: "customer-early", name: "Early", role: "customer", cityId: "tehran", phone: "09120000011", createdAt: "2025-01-01T00:00:00.000Z" },
    { id: "customer-late", name: "Late", role: "customer", cityId: "tehran", phone: "09120000012", createdAt: "2025-01-03T00:00:00.000Z" },
  ]);
});

afterEach(() => vi.unstubAllGlobals());

describe("first-N campaigns", () => {
  it("orders by deterministic account creation time and id tie-breaker", () => {
    expect(firstNCustomerIds([
      { id: "b", role: "customer", createdAt: "2025-01-01T00:00:00.000Z" },
      { id: "a", role: "customer", createdAt: "2025-01-01T00:00:00.000Z" },
      { id: "old", role: "customer", createdAt: "2024-01-01T00:00:00.000Z" },
      { id: "inactive", role: "customer", active: false, createdAt: "2020-01-01T00:00:00.000Z" },
    ], 2)).toEqual(["old", "a"]);
  });

  it("preserves account timestamps on edits and backfills legacy accounts deterministically", () => {
    const seed = listMockAccounts().find((account) => account.id === "customer-ali")!;
    saveMockAccount({ ...seed, name: "نام به‌روز" });
    expect(listMockAccounts().find((account) => account.id === seed.id)?.createdAt).toBe(seed.createdAt);

    writeJson("authAccounts", [
      { id: "legacy-customer", name: "Legacy", role: "customer", cityId: "tehran", phone: "09120000013" },
    ]);
    const first = listMockAccounts().find((account) => account.id === "legacy-customer")?.createdAt;
    expect(first).toBeDefined();
    expect(listMockAccounts().find((account) => account.id === "legacy-customer")?.createdAt).toBe(first);
    expect(firstNCustomerIds(listMockAccounts(), 1)).toEqual(["customer-ali"]);
  });

  it("allows only the cohort, supports manual admin recording, and deduplicates retries", async () => {
    const saved = await mockCampaignService.save({ title: "اولین مشتریان", limit: 2 });
    const campaign = saved[0]!;
    expect(campaign.usedCount).toBe(0);

    writeJson("session", customer);
    const offers = await mockCampaignService.listAvailable();
    expect(offers.find((item) => item.id === campaign.id)).toMatchObject({
      eligible: true,
      redeemed: false,
      remaining: 2,
      canRedeem: true,
    });

    writeJson("session", admin);
    await expect(async () => mockCampaignService.redeem(campaign.id, "customer-late")).rejects.toThrow("campaign:not_eligible");
    const first = await mockCampaignService.redeem(campaign.id, "customer-early");
    const retry = await mockCampaignService.redeem(campaign.id, "customer-early");
    expect(first.usedCount).toBe(1);
    expect(retry.usedCount).toBe(1);
    expect(readCampaignRedemptions()).toHaveLength(1);

    writeJson("session", { ...customer, userId: "customer-late" });
    await expect(async () => mockCampaignService.redeem(campaign.id)).rejects.toThrow("campaign:not_eligible");

    writeJson("session", admin);
    await mockCampaignService.redeem(campaign.id, "customer-ali");
    expect(readCampaigns().find((item) => item.id === campaign.id)?.usedCount).toBe(2);
    expect(await mockCampaignService.redeem(campaign.id, "customer-early")).toMatchObject({ usedCount: 2 });
    expect(readCampaignRedemptions()).toHaveLength(2);
  });

  it("requires a dedicated admin session for management and a customer for self-service offers", async () => {
    writeJson("session", customer);
    expect(() => mockCampaignService.list()).toThrow("admin:forbidden");
    await expect(async () => mockCampaignService.save({ title: "غیرمجاز", limit: 1 })).rejects.toThrow("admin:forbidden");
    writeJson("session", admin);
    await expect(async () => mockCampaignService.listAvailable()).rejects.toThrow("campaign:forbidden");
  });
});
