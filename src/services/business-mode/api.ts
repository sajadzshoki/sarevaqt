import { invalidateBusinessCache } from "@/lib/businessCache";
import { invalidateHomeCache } from "@/lib/homeCache";
import type { BusinessMode, BusinessModeStatus } from "@/types/models";
import type { BusinessModeService } from "../types";

export const apiBusinessModeService: BusinessModeService = {
  async getStatus(businessId: string): Promise<BusinessModeStatus> {
    const response = await fetch(`/api/businesses/${encodeURIComponent(businessId)}/mode`);
    if (!response.ok) throw new Error(`business_mode: ${response.status}`);
    return (await response.json()) as BusinessModeStatus;
  },

  async updateMode(businessId: string, mode: BusinessMode): Promise<BusinessModeStatus> {
    const response = await fetch(`/api/businesses/${encodeURIComponent(businessId)}/mode`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    if (!response.ok) throw new Error(`business_mode: ${response.status}`);
    const status = (await response.json()) as BusinessModeStatus;
    invalidateBusinessCache();
    invalidateHomeCache();
    return status;
  },
};
