import directory from "@/mocks/discovery.json";
import home from "@/mocks/home.json";
import neighborhoods from "@/mocks/neighborhoods.json";
import { readBusinessMode } from "@/mocks/modeStore";
import type { BusinessMode, BusinessSummary, DiscoveryFilters, DiscoveryResult, HomeData, Neighborhood } from "@/types/models";

type DirectoryBusiness = BusinessSummary & {
  cityId: string;
  categoryId: string;
  neighborhoodId: string;
  serviceNames: string[];
  mode: BusinessMode;
};

/** Small typed directory used by the customer discovery screen and mock API. */
export const mockDiscoveryService = {
  search(filters: DiscoveryFilters): DiscoveryResult {
    const source = directory as DirectoryBusiness[];
    const query = filters.query?.trim().toLocaleLowerCase("fa") ?? "";
    const businesses = source
      .filter((item) => item.cityId === filters.cityId)
      .filter((item) => !filters.neighborhoodId || item.neighborhoodId === filters.neighborhoodId)
      .filter((item) => !filters.categoryId || filters.categoryId === "all" || item.categoryId === filters.categoryId)
      .filter((item) => !filters.onlineBooking || readBusinessMode(item.id, item.mode) === "booking")
      .filter((item) => !query || `${item.name} ${item.serviceNames.join(" ")}`.toLocaleLowerCase("fa").includes(query))
      .map((item) => ({
        ...item,
        mode: readBusinessMode(item.id, item.mode),
      }));
    if (filters.sort === "distance" && filters.lat != null && filters.lng != null) {
      businesses.sort((a, b) => Math.hypot((a.lat ?? 0) - filters.lat!, (a.lng ?? 0) - filters.lng!)
        - Math.hypot((b.lat ?? 0) - filters.lat!, (b.lng ?? 0) - filters.lng!));
    } else {
      businesses.sort((a, b) => b.rating - a.rating || (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    }
    return {
      categories: (home as HomeData).categories,
      neighborhoods: (neighborhoods as Neighborhood[]).filter((item) => item.cityId === filters.cityId),
      businesses,
    };
  },
};
