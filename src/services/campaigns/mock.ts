import { listMockAccounts, type MockAccount } from "@/mocks/authAccounts";
import {
  readCampaignRedemptions,
  readCampaigns,
  writeCampaignRedemptions,
  writeCampaigns,
} from "@/mocks/campaignStore";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { firstNCustomerIds } from "@/lib/campaigns";
import type { Campaign, CampaignRedemption } from "@/types/models";
import type {
  CampaignInput,
  CampaignOffer,
  CampaignService,
  MaybePromise,
} from "../types";
import { adminReady, currentSession } from "../admin/shared";

function invalid(message = "campaign:invalid"): never {
  throw new Error(message);
}

function isAdmin(): boolean {
  const session = currentSession();
  return session.role === "admin" && Boolean(session.userId) && session.adminAuthenticated === true;
}

function requireCustomer(): string {
  const session = currentSession();
  if (!session.userId || session.role !== "customer") throw new Error("campaign:forbidden");
  return session.userId;
}

function customerReady<T>(load: () => T): MaybePromise<T> {
  requireCustomer();
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

function redemptionsFor(campaignId: string): CampaignRedemption[] {
  return readCampaignRedemptions().filter((item) => item.campaignId === campaignId);
}

function usedCustomers(campaignId: string): Set<string> {
  return new Set(redemptionsFor(campaignId).map((item) => item.customerId));
}

function withUsage(campaign: Campaign): Campaign {
  return { ...campaign, usedCount: usedCustomers(campaign.id).size };
}

function listWithUsage(): Campaign[] {
  return readCampaigns().map(withUsage);
}

function cohortFor(campaign: Campaign): MockAccount[] {
  const ids = firstNCustomerIds(listMockAccounts(), campaign.limit);
  const byId = new Map(listMockAccounts().map((account) => [account.id, account]));
  return ids.flatMap((id) => {
    const account = byId.get(id);
    return account ? [account] : [];
  });
}

function offerFor(campaign: Campaign, customerId: string): CampaignOffer {
  const current = withUsage(campaign);
  const redeemed = usedCustomers(campaign.id).has(customerId);
  const eligible = cohortFor(current).some((account) => account.id === customerId);
  const remaining = Math.max(0, current.limit - current.usedCount);
  return {
    ...current,
    eligible,
    redeemed,
    remaining,
    canRedeem: eligible && !redeemed && remaining > 0,
  };
}

function redeemRecord(campaignId: string, customerId?: string): Campaign {
  const session = currentSession();
  const admin = isAdmin();
  if (!admin && (!session.userId || session.role !== "customer")) invalid("campaign:forbidden");
  if (admin && !customerId) invalid("campaign:customer_required");
  if (!admin && customerId !== undefined && customerId !== session.userId) invalid("campaign:forbidden");
  const customerIdToRedeem: string = admin ? customerId! : session.userId!;

  const campaign = readCampaigns().find((item) => item.id === campaignId);
  if (!campaign) invalid("campaign:not_found");
  if (!campaign.active) invalid("campaign:inactive");
  const redemptions = readCampaignRedemptions();
  const existing = redemptions.find((item) =>
    item.campaignId === campaignId && item.customerId === customerIdToRedeem);
  if (existing) return withUsage(campaign);

  const cohort = cohortFor(campaign);
  if (!cohort.some((account) => account.id === customerIdToRedeem)) invalid("campaign:not_eligible");
  const usedCount = usedCustomers(campaignId).size;
  if (usedCount >= campaign.limit) invalid("campaign:limit_reached");

  const redemption: CampaignRedemption = {
    id: `campaign-redemption:${campaignId}:${customerIdToRedeem}`,
    campaignId,
    customerId: customerIdToRedeem,
    createdAt: scenarioNow().toISOString(),
  };
  const nextRedemptions = [...redemptions, redemption];
  const nextCampaign = withUsage({ ...campaign });
  // withUsage reads the old store, so calculate the returned usage explicitly.
  nextCampaign.usedCount = usedCount + 1;
  writeCampaignRedemptions(nextRedemptions);
  writeCampaigns(readCampaigns().map((item) => item.id === campaignId ? nextCampaign : item));
  return nextCampaign;
}

export const mockCampaignService: CampaignService = {
  list(): MaybePromise<Campaign[]> {
    return adminReady(() => readScenario() === "empty" ? [] : listWithUsage(), "campaigns", "view");
  },

  listAvailable(): MaybePromise<CampaignOffer[]> {
    return customerReady(() => {
      if (readScenario() === "empty") return [];
      const customerId = requireCustomer();
      return readCampaigns()
        .filter((campaign) => campaign.active)
        .map((campaign) => offerFor(campaign, customerId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    });
  },

  save(input: CampaignInput): MaybePromise<Campaign[]> {
    return adminReady(() => {
      const title = input.title.trim();
      if (!title || !Number.isInteger(input.limit) || input.limit <= 0) invalid();
      const current = readCampaigns();
      const existing = input.id ? current.find((item) => item.id === input.id) : undefined;
      if (input.id && !existing) invalid("campaign:not_found");
      const usedCount = existing ? usedCustomers(existing.id).size : 0;
      if (input.limit < usedCount) invalid("campaign:limit_below_used");
      const campaign: Campaign = {
        id: existing?.id ?? `campaign-${Date.now()}`,
        title,
        limit: input.limit,
        usedCount,
        active: input.active ?? existing?.active ?? true,
        createdAt: existing?.createdAt ?? scenarioNow().toISOString(),
      };
      writeCampaigns(existing
        ? current.map((item) => item.id === campaign.id ? campaign : item)
        : [...current, campaign]);
      return listWithUsage();
    }, "campaigns", "edit");
  },

  redeem(campaignId: string, customerId?: string): MaybePromise<Campaign> {
    if (isAdmin()) return adminReady(() => redeemRecord(campaignId, customerId), "campaigns", "edit");
    return customerReady(() => redeemRecord(campaignId, customerId));
  },
};
