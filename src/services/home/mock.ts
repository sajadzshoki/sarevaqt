import homeJson from "@/mocks/home.json";
import { readAdminCategories, readAdminLocations } from "@/mocks/adminStore";
import { readHomeBanner } from "@/mocks/homeBannerStore";
import { listBusinessDetails } from "@/mocks/businessDirectory";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import { projectBusinessSummaryPrivacy } from "@/lib/businessPrivacy";
import { isBusinessVisible } from "@/lib/businessStatus";
import { sortByDistance } from "@/lib/distance";
import { categoriesForHome, normalizeCategory } from "@/lib/categoryPresentation";
import type { BusinessSummary, HomeData } from "@/types/models";
import type { HomeOrigin, HomeService, MaybePromise } from "../types";

const base = homeJson as HomeData;

function payload(cityId: string, origin?: HomeOrigin | null): HomeData {
  const city = readAdminLocations().cities.find((item) => item.id === cityId) ?? base.city;
  const details = listBusinessDetails();
  const nearbyBusinesses: BusinessSummary[] = [
    ...base.nearbyBusinesses.map((item) => {
      const detail = details.find((business) => business.id === item.id);
      return {
        ...item,
        name: detail?.name ?? item.name,
        coverUrl: detail?.gallery.coverUrl ?? item.coverUrl,
        logoUrl: detail ? detail.logoUrl ?? undefined : item.logoUrl,
        rating: detail?.rating ?? item.rating,
        reviewCount: detail?.reviewCount ?? item.reviewCount,
        serviceNames: detail?.services.map((service) => service.name) ?? item.serviceNames,
        isOpen: detail?.isOpen ?? item.isOpen,
        mode: readBusinessMode(item.id, detail?.mode ?? item.mode ?? "booking"),
      };
    }),
    ...details.filter((detail) => detail.id.startsWith("admin-business-")).map((detail) => ({
      id: detail.id,
      name: detail.name,
      coverUrl: detail.gallery.coverUrl,
      logoUrl: detail.logoUrl ?? undefined,
      rating: detail.rating,
      reviewCount: detail.reviewCount,
      distanceKm: detail.distanceKm,
      isFavorite: false,
      hasDetail: true,
      cityId: detail.cityId,
      neighborhoodId: detail.neighborhoodId,
      categoryId: ["health", "barber", "sport", "car", "health"][details.indexOf(detail) % 5],
      mode: readBusinessMode(detail.id, detail.mode ?? "booking"),
      isOpen: detail.isOpen,
      serviceNames: detail.services.map((service) => service.name),
      amenities: detail.amenities,
    })),
  ].filter((item) => isBusinessVisible(details.find((detail) => detail.id === item.id) ?? { status: undefined }));
  // Keep coordinates internal until distance has been calculated; the public
  // booking-summary projection removes them before the payload leaves the service.
  const sortedBusinesses = origin ? sortByDistance(nearbyBusinesses, origin) : nearbyBusinesses;
  const projectedBusinesses = sortedBusinesses.map(projectBusinessSummaryPrivacy);
  const allCategory = base.categories.find((item) => item.id === "all");
  const banner = readHomeBanner();
  const data: HomeData = {
    ...base,
    promotion: banner.active
      ? { id: "promo-admin", discountPercent: banner.discountPercent, subtitle: banner.subtitle, imageUrl: banner.imageUrl }
      : null,
    city,
    categories: categoriesForHome([
      ...(allCategory ? [normalizeCategory(allCategory, 0)] : []),
      ...readAdminCategories(),
    ]),
    nearbyBusinesses: projectedBusinesses,
  };
  // The original nearby carousel is Tehran-only; generated records use their own city.
  if (cityId !== base.city.id) data.nearbyBusinesses = projectedBusinesses.filter((item) => item.cityId === cityId);
  if (readScenario() === "empty") {
    return { ...data, categories: [], nearbyBusinesses: [], hasUnreadNotifications: false };
  }
  return data;
}

export const mockHomeService: HomeService = {
  getHome(cityId: string, origin?: HomeOrigin | null): MaybePromise<HomeData> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(() => payload(cityId, origin));
    return payload(cityId, origin);
  },
};
