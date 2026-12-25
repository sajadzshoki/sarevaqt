import type { BusinessDetail } from "@/types/models";
import type { BusinessService } from "../types";

export const apiBusinessService: BusinessService = {
  async getBusinessDetail(id: string): Promise<BusinessDetail | null> {
    const response = await fetch(`/api/businesses/${encodeURIComponent(id)}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`business: ${response.status}`);
    return (await response.json()) as BusinessDetail;
  },
};
