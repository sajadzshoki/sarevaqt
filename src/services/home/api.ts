import { projectBusinessSummaryPrivacy } from "@/lib/businessPrivacy";
import { categoriesForHome } from "@/lib/categoryPresentation";
import type { HomeData } from "@/types/models";
import type { HomeOrigin, HomeService } from "../types";

export const apiHomeService: HomeService = {
  async getHome(cityId: string, origin?: HomeOrigin | null): Promise<HomeData> {
    const params = new URLSearchParams({ cityId });
    if (origin) {
      params.set("lat", String(origin.lat));
      params.set("lng", String(origin.lng));
    }
    const response = await fetch(`/api/home?${params}`);
    if (!response.ok) throw new Error(`home: ${response.status}`);
    const data = (await response.json()) as HomeData;
    // The API server must perform the same projection; this also protects older
    // unscoped payloads without changing the showcase payload.
    return {
      ...data,
      categories: categoriesForHome(data.categories ?? []),
      nearbyBusinesses: data.nearbyBusinesses.map((business) => projectBusinessSummaryPrivacy({
        ...business,
        cityId: business.cityId ?? cityId,
      })),
    };
  },
};
