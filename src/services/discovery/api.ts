import { projectBusinessSummaryPrivacy } from "@/lib/businessPrivacy";
import { categoriesForDiscovery } from "@/lib/categoryPresentation";
import type { DiscoveryFilters, DiscoveryResult } from "@/types/models";

export const apiDiscoveryService = {
  async search(filters: DiscoveryFilters): Promise<DiscoveryResult> {
    const params = new URLSearchParams({ cityId: filters.cityId });
    for (const key of ["neighborhoodId", "query", "categoryId"] as const) {
      if (filters[key]) params.set(key, filters[key]!);
    }
    if (filters.offset != null) params.set("offset", String(filters.offset));
    if (filters.limit != null) params.set("limit", String(filters.limit));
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
    const response = await fetch(`/api/discovery?${params}`);
    if (!response.ok) throw new Error(`discovery: ${response.status}`);
    const result = (await response.json()) as DiscoveryResult;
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
