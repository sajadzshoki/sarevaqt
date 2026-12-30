import { projectBusinessSummaryPrivacy } from "@/lib/businessPrivacy";
import { categoriesForDiscovery } from "@/lib/categoryPresentation";
import type { DiscoveryFilters, DiscoveryResult } from "@/types/models";
import { apiRequest } from "../http";

const PAGE_SIZE = 50;

async function fetchAllDiscoveryPages(params: URLSearchParams): Promise<DiscoveryResult> {
  const businesses: DiscoveryResult["businesses"] = [];
  let offset = 0;
  let page: DiscoveryResult | undefined;
  do {
    const pageParams = new URLSearchParams(params);
    pageParams.set("offset", String(offset));
    pageParams.set("limit", String(PAGE_SIZE));
    page = await apiRequest<DiscoveryResult>(`/discovery?${pageParams}`);
    businesses.push(...page.businesses);
    offset += page.businesses.length;
  } while (page.hasMore && page.businesses.length > 0);
  if (!page) throw new Error("discovery page missing");
  return { ...page, businesses, offset: 0, limit: businesses.length, hasMore: false };
}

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
    const result = filters.limit == null
      ? await fetchAllDiscoveryPages(params)
      : await apiRequest<DiscoveryResult>(`/discovery?${params}`);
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
