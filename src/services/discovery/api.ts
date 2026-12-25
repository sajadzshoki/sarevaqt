import type { DiscoveryFilters, DiscoveryResult } from "@/types/models";

export const apiDiscoveryService = {
  async search(filters: DiscoveryFilters): Promise<DiscoveryResult> {
    const params = new URLSearchParams({ cityId: filters.cityId });
    for (const key of ["neighborhoodId", "query", "categoryId"] as const) {
      if (filters[key]) params.set(key, filters[key]!);
    }
    if (filters.onlineBooking) params.set("onlineBooking", "true");
    if (filters.sort) params.set("sort", filters.sort);
    if (filters.lat != null) params.set("lat", String(filters.lat));
    if (filters.lng != null) params.set("lng", String(filters.lng));
    const response = await fetch(`/api/discovery?${params}`);
    if (!response.ok) throw new Error(`discovery: ${response.status}`);
    return (await response.json()) as DiscoveryResult;
  },
};
