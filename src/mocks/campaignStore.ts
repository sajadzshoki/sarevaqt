import { readJson, writeJson } from "./store";
import type { Campaign, CampaignRedemption } from "@/types/models";

export function readCampaigns(): Campaign[] {
  return readJson<Campaign[]>("campaigns", []);
}

export function writeCampaigns(campaigns: Campaign[]): void {
  writeJson("campaigns", campaigns);
}

export function readCampaignRedemptions(): CampaignRedemption[] {
  return readJson<CampaignRedemption[]>("campaignRedemptions", []);
}

export function writeCampaignRedemptions(redemptions: CampaignRedemption[]): void {
  writeJson("campaignRedemptions", redemptions);
}
