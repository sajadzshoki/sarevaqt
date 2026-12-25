import homeJson from "@/mocks/home.json";
import { readAdminCategories, readAdminLocations } from "@/mocks/adminStore";
import { listBusinessDetails } from "@/mocks/businessDirectory";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import { projectBusinessSummaryPrivacy } from "@/lib/businessPrivacy";
import { sortByDistance } from "@/lib/distance";
import type { HomeData } from "@/types/models";
import type { HomeOrigin, HomeService, MaybePromise } from "../types";

const base = homeJson as HomeData;

function payload(cityId: string, origin?: HomeOrigin | null): HomeData {
  const city = readAdminLocations().cities.find((item) => item.id === cityId) ?? base.city;
  const details = listBusinessDetails();
  const nearbyBusinesses = base.nearbyBusinesses.map((item) => {
    const detail = details.find((business) => business.id === item.id);
    return {
      ...item,
      name: detail?.name ?? item.name,
      coverUrl: detail?.gallery.coverUrl ?? item.coverUrl,
      rating: detail?.rating ?? item.rating,
      reviewCount: detail?.reviewCount ?? item.reviewCount,
      mode: readBusinessMode(item.id, detail?.mode ?? item.mode ?? "booking"),
    };
  });
  // Keep coordinates internal until distance has been calculated; the public
  // booking-summary projection removes them before the payload leaves the service.
  const sortedBusinesses = origin ? sortByDistance(nearbyBusinesses, origin) : nearbyBusinesses;
  const projectedBusinesses = sortedBusinesses.map(projectBusinessSummaryPrivacy);
  const allCategory = base.categories.find((item) => item.id === "all");
  const data: HomeData = {
    ...base,
    city,
    categories: [
      ...(allCategory ? [allCategory] : []),
      ...readAdminCategories().filter((item) => item.active !== false),
    ],
    nearbyBusinesses: projectedBusinesses,
  };
  // The seed only has businesses in the seeded city (CUS-5).
  if (cityId !== base.city.id) data.nearbyBusinesses = [];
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
