import directory from "@/mocks/discovery.json";
import home from "@/mocks/home.json";
import { readAdminCategories, readAdminLocations } from "@/mocks/adminStore";
import { listBusinessDetails } from "@/mocks/businessDirectory";
import { readCustomBusinesses } from "@/mocks/businessStore";
import { readBusinessMode } from "@/mocks/modeStore";
import { sortByDistance } from "@/lib/distance";
import { projectBusinessSummaryPrivacy } from "@/lib/businessPrivacy";
import { isBusinessVisible } from "@/lib/businessStatus";
import { categoriesForDiscovery, normalizeCategory } from "@/lib/categoryPresentation";
import type { BusinessMode, BusinessSummary, DiscoveryFilters, DiscoveryResult, HomeData } from "@/types/models";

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
    const details = listBusinessDetails();
    const categories = readAdminCategories();
    const seedSource: DirectoryBusiness[] = (directory as DirectoryBusiness[]).map((item) => {
      const detail = details.find((business) => business.id === item.id);
      const mode = readBusinessMode(item.id, detail?.mode ?? item.mode ?? "booking");
      return {
        ...item,
        name: detail?.name ?? item.name,
        coverUrl: detail?.gallery.coverUrl ?? item.coverUrl,
        logoUrl: detail ? detail.logoUrl ?? undefined : item.logoUrl,
        rating: detail?.rating ?? item.rating,
        reviewCount: detail?.reviewCount ?? item.reviewCount,
        serviceNames: detail?.services.map((service) => service.name) ?? item.serviceNames,
        mode,
        isVerified: detail?.isVerified ?? item.isVerified,
        isOpen: detail?.isOpen ?? item.isOpen,
        amenities: detail?.amenities ?? item.amenities,
      };
    });
    const customSource: DirectoryBusiness[] = readCustomBusinesses().map((detail) => ({
      id: detail.id,
      name: detail.name,
      coverUrl: detail.gallery.coverUrl,
      logoUrl: detail.logoUrl ?? undefined,
      rating: detail.rating,
      reviewCount: detail.reviewCount,
      distanceKm: detail.distanceKm,
      isFavorite: false,
      hasDetail: true,
      cityId: detail.cityId ?? "",
      neighborhoodId: detail.neighborhoodId ?? "",
      categoryId: categories.find((category) => category.id === detail.category || category.name === detail.category)?.id ?? "",
      serviceNames: detail.services.map((service) => service.name),
      mode: readBusinessMode(detail.id, detail.mode ?? "booking"),
      isVerified: detail.isVerified,
      isOpen: detail.isOpen,
      amenities: detail.amenities,
      lat: detail.lat,
      lng: detail.lng,
    }));
    const generatedSource: DirectoryBusiness[] = details
      .filter((detail) => detail.id.startsWith("admin-business-"))
      .map((detail) => ({
        id: detail.id,
        name: detail.name,
        coverUrl: detail.gallery.coverUrl,
        logoUrl: detail.logoUrl ?? undefined,
        rating: detail.rating,
        reviewCount: detail.reviewCount,
        distanceKm: detail.distanceKm,
        isFavorite: false,
        hasDetail: true,
        cityId: detail.cityId ?? "",
        neighborhoodId: detail.neighborhoodId ?? "",
        categoryId: ["health", "barber", "sport", "car", "health"][details.indexOf(detail) % 5] ?? "health",
        serviceNames: detail.services.map((service) => service.name),
        mode: readBusinessMode(detail.id, detail.mode ?? "booking"),
        isVerified: false,
        isOpen: detail.isOpen,
        amenities: detail.amenities,
        lat: detail.lat,
        lng: detail.lng,
      }));
    const source = [...seedSource, ...generatedSource, ...customSource];
    const query = filters.query?.trim().toLocaleLowerCase("fa") ?? "";
    const mode = filters.mode ?? (filters.onlineBooking ? "booking" : undefined);
    let businesses = source
      .filter((item) => isBusinessVisible(details.find((detail) => detail.id === item.id) ?? { status: undefined }))
      .filter((item) => item.cityId === filters.cityId)
      .filter((item) => !filters.neighborhoodId || item.neighborhoodId === filters.neighborhoodId)
      .filter((item) => !filters.categoryId || filters.categoryId === "all" || item.categoryId === filters.categoryId)
      .filter((item) => !categories.some((category) => category.id === item.categoryId && category.active === false))
      .filter((item) => !mode || item.mode === mode)
      .filter((item) => filters.minRating == null || item.rating >= filters.minRating)
      .filter((item) => filters.minReviews == null || (item.reviewCount ?? 0) >= filters.minReviews)
      .filter((item) => !filters.verified || item.isVerified === true)
      .filter((item) => !filters.open || item.isOpen === true)
      .filter((item) => !filters.amenities?.length
        || filters.amenities.every((key) => item.amenities?.includes(key) === true))
      .filter((item) => !query || `${item.name} ${item.serviceNames.join(" ")}`.toLocaleLowerCase("fa").includes(query))
      .map((item) => ({
        ...item,
        isFavorite: item.isFavorite ?? false,
        mode: readBusinessMode(item.id, item.mode),
      }));
    if (filters.sort === "distance" && filters.lat != null && filters.lng != null) {
      businesses = sortByDistance(businesses, { lat: filters.lat, lng: filters.lng });
    } else {
      businesses.sort((a, b) => b.rating - a.rating || (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    }
    const allCategory = (home as HomeData).categories.find((item) => item.id === "all");
    return {
      categories: categoriesForDiscovery([
        ...(allCategory ? [normalizeCategory(allCategory, 0)] : []),
        ...categories,
      ]),
      neighborhoods: readAdminLocations().neighborhoods.filter((item) =>
        item.cityId === filters.cityId && item.active !== false),
      // Sort with the internal coordinates first, then return only public summary fields.
      businesses: businesses.map(projectBusinessSummaryPrivacy),
    };
  },
};
