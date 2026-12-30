import { projectBusinessSummaryPrivacy } from "@/lib/businessPrivacy";
import { categoriesForDiscovery } from "@/lib/categoryPresentation";
import { DISCOVERY_MAX_PAGE_SIZE, DISCOVERY_PAGE_SIZE } from "@/lib/discoveryLimits";
import type { DiscoveryFilters, DiscoveryResult } from "@/types/models";
import { apiRequest } from "../http";

function pageLimit(limit: number | undefined): number {
  const raw = limit == null ? DISCOVERY_PAGE_SIZE : Math.max(1, Math.floor(limit));
  return Math.min(raw, DISCOVERY_MAX_PAGE_SIZE);
}

export const apiDiscoveryService = {
  async search(filters: DiscoveryFilters): Promise<DiscoveryResult> {
    const params = new URLSearchParams({ cityId: filters.cityId });
    for (const key of ["neighborhoodId", "query", "categoryId"] as const) {
      if (filters[key]) params.set(key, filters[key]!);
    }
    params.set("offset", String(filters.offset ?? 0));
    params.set("limit", String(pageLimit(filters.limit)));
    if (filters.mode) params.set("mode", filters.mode);
    else if (filters.onlineBooking) params.set("onlineBooking", "true");
    if (filters.minRating != null) params.set("minRating", String(filters.minRating));
    if (filters.minReviews != null) params.set("minReviews", String(filters.minReviews));
    if (filters.verified) params.set("verified", "true");
    if (filters.open) params.set("open", "true");
    if (filters.amenities?.length) params.set("amenities", filters.amenities.join(","));
    if (filters.sort) params.set("sort", filters.sort);
    if (filters.lat != null) params.set("lat", String(filters.lat));
    if (filters.lng != null) params.set("lng", String(filters.lng));
    const result = await apiRequest<DiscoveryResult>(`/discovery?${params}`);
    return {
      ...result,
      categories: categoriesForDiscovery(result.categories ?? []),
      businesses: result.businesses.map((business) => projectBusinessSummaryPrivacy({
        ...business,
        cityId: business.cityId ?? filters.cityId,
      })),
    };
  },
};
