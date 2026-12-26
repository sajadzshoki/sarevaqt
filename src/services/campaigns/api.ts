import type { CampaignInput, CampaignService } from "../types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (!response.ok) throw new Error(`campaign: ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const apiCampaignService: CampaignService = {
  list: () => request("/admin/campaigns"),
  listAvailable: () => request("/campaigns/offers"),
  save: (input: CampaignInput) => request("/admin/campaigns", {
    method: "POST",
    body: JSON.stringify(input),
  }),
  redeem: (campaignId: string, customerId?: string) => request(
    `/campaigns/${encodeURIComponent(campaignId)}/redemptions`,
    {
      method: "POST",
      body: JSON.stringify(customerId === undefined ? {} : { customerId }),
    },
  ),
};
