import type { CampaignInput, CampaignService } from "../types";
import { apiRequest } from "../http";

export const apiCampaignService: CampaignService = {
  list: () => apiRequest("/admin/campaigns"),
  listAvailable: () => apiRequest("/campaigns/offers"),
  save: (input: CampaignInput) => apiRequest("/admin/campaigns", { method: "POST", body: input }),
  redeem: (campaignId: string, customerId?: string) => apiRequest(
    `/campaigns/${encodeURIComponent(campaignId)}/redemptions`,
    {
      method: "POST",
      body: customerId === undefined ? {} : { customerId },
    },
  ),
};
