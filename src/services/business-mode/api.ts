import { invalidateBusinessCache } from "@/lib/businessCache";
import { invalidateHomeCache } from "@/lib/homeCache";
import type { BusinessMode, BusinessModeStatus } from "@/types/models";
import type { BusinessModeService } from "../types";
import { apiRequest } from "../http";

export const apiBusinessModeService: BusinessModeService = {
  getStatus(businessId: string): Promise<BusinessModeStatus> {
    return apiRequest(`/businesses/${encodeURIComponent(businessId)}/mode`);
  },

  async updateMode(businessId: string, mode: BusinessMode): Promise<BusinessModeStatus> {
    const status = await apiRequest<BusinessModeStatus>(`/businesses/${encodeURIComponent(businessId)}/mode`, {
      method: "PATCH",
      body: { mode },
    });
    invalidateBusinessCache();
    invalidateHomeCache();
    return status;
  },
};
