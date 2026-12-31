import directory from "@/mocks/discovery.json";
import home from "@/mocks/home.json";
import { readAdminCategories, readAdminLocations } from "@/mocks/adminStore";
import { listBusinessDetails } from "@/mocks/businessDirectory";
import { readCustomBusinesses } from "@/mocks/businessStore";
import { readBusinessMode } from "@/mocks/modeStore";
import { sortByPublicDistance } from "@/lib/distance";
import { projectBusinessSummaryPrivacy, withLocationCenters, withPublicMapPoint } from "@/lib/businessPrivacy";
import { DISCOVERY_MAX_PAGE_SIZE, DISCOVERY_PAGE_SIZE } from "@/lib/discoveryLimits";
import { normalizePersianSearch, searchDocument } from "@/lib/persianSearch";
import { isBusinessVisible } from "@/lib/businessStatus";
import { categoriesForDiscovery, normalizeCategory } from "@/lib/categoryPresentation";
import type { BusinessMode, BusinessSummary, Category, DiscoveryFilters, DiscoveryResult, HomeData, Neighborhood } from "@/types/models";

type DirectoryBusiness = BusinessSummary & {
  cityId: string;
  categoryId: string;
  neighborhoodId: string;
  serviceNames: string[];
  mode: BusinessMode;
};

const covers = ["/media/businesses/aria-cover.jpg", "/media/businesses/sportlife-cover.jpg"];
const logos = ["/media/businesses/aria-logo.png", "/media/businesses/sportlife-logo.png", "/media/businesses/healthplus-logo.png"];

/** A read-only customer-list cohort used only by paginated discovery requests. */
function paginatedCohort(cityId: string, categories: Category[], neighborhoods: Neighborhood[]): DirectoryBusiness[] {
  const availableCategories = categories.filter((category) => category.id !== "all" && category.active !== false);
  const categoryIds = availableCategories.length ? availableCategories.map((category) => category.id) : ["health"];
  const neighborhoodIds = neighborhoods.length ? neighborhoods.map((neighborhood) => neighborhood.id) : [`${cityId}-central`];
  return Array.from({ length: 48 }, (_, index): DirectoryBusiness => ({
    id: `mock-${cityId}-${String(index + 1).padStart(2, "0")}`,
    name: `کسب‌وکار نمونه ${index + 1}`,
    coverUrl: covers[index % covers.length] ?? covers[0]!,
    logoUrl: logos[index % logos.length],
    rating: Number((3.9 + (index % 10) * 0.1).toFixed(1)),
    reviewCount: 12 + index * 2,
    distanceKm: Number((1.2 + (index % 12) * 0.8).toFixed(1)),
    isFavorite: false,
    hasDetail: false,
    cityId,
    neighborhoodId: neighborhoodIds[index % neighborhoodIds.length] ?? `${cityId}-central`,
    categoryId: categoryIds[index % categoryIds.length] ?? "health",
    serviceNames: ["خدمات نوبت‌دهی", "مشاوره و رزرو"],
    mode: "booking",
    isVerified: false,
    isOpen: index % 7 !== 0,
    amenities: index % 3 === 0 ? ["online_booking", "wifi"] : ["online_booking"],
    lat: 35.7 + index * 0.001,
    lng: 51.4 + index * 0.001,
  }));
}

/** Small typed directory used by the customer discovery screen and mock API. */
export const mockDiscoveryService = {
  search(filters: DiscoveryFilters): DiscoveryResult {
    const details = listBusinessDetails();
    const categories = readAdminCategories();
    const locations = readAdminLocations();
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
        serviceNames: detail?.services.filter((service) => service.active !== false).map((service) => service.name) ?? item.serviceNames,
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
      serviceNames: detail.services.filter((service) => service.active !== false).map((service) => service.name),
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
        serviceNames: detail.services.filter((service) => service.active !== false).map((service) => service.name),
        mode: readBusinessMode(detail.id, detail.mode ?? "booking"),
        isVerified: false,
        isOpen: detail.isOpen,
        amenities: detail.amenities,
        lat: detail.lat,
        lng: detail.lng,
      }));
    const demoSource = filters.offset == null ? [] : paginatedCohort(
      filters.cityId,
      categories,
      locations.neighborhoods.filter((item) => item.cityId === filters.cityId && item.active !== false),
    );
    const source = [...seedSource, ...demoSource, ...generatedSource, ...customSource];
    const query = filters.query ? normalizePersianSearch(filters.query) : "";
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
      .filter((item) => !query || searchDocument(item.name, item.serviceNames).includes(query))
      .map((item) => withPublicMapPoint(withLocationCenters(item, locations)));
    if (filters.sort === "distance" && filters.lat != null && filters.lng != null) {
      businesses = sortByPublicDistance(businesses, { lat: filters.lat, lng: filters.lng });
    } else {
      businesses.sort((a, b) => b.rating - a.rating || (b.reviewCount ?? 0) - (a.reviewCount ?? 0));
    }
    const total = businesses.length;
    const offset = Math.max(0, Math.floor(filters.offset ?? 0));
    const limit = Math.min(
      Math.max(1, Math.floor(filters.limit ?? DISCOVERY_PAGE_SIZE)),
      DISCOVERY_MAX_PAGE_SIZE,
    );
    const page = businesses.slice(offset, offset + limit);
    const allCategory = (home as HomeData).categories.find((item) => item.id === "all");
    return {
      categories: categoriesForDiscovery([
        ...(allCategory ? [normalizeCategory(allCategory, 0)] : []),
        ...categories,
      ]),
      neighborhoods: locations.neighborhoods.filter((item) =>
        item.cityId === filters.cityId && item.active !== false),
      // Sort with the internal coordinates first, then return only public summary fields.
      businesses: page.map(projectBusinessSummaryPrivacy),
      total,
      offset,
      limit,
      hasMore: offset + page.length < total,
    };
  },
};
