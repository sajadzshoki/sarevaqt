import type { HomeData } from "@/types/models";
import type { HomeService } from "../types";

export const apiHomeService: HomeService = {
  async getHome(cityId: string): Promise<HomeData> {
    const response = await fetch(`/api/home?cityId=${encodeURIComponent(cityId)}`);
    if (!response.ok) throw new Error(`home: ${response.status}`);
    return (await response.json()) as HomeData;
  },
};
