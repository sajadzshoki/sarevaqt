import locations from "@/mocks/locations.json";
import homeJson from "@/mocks/home.json";
import { readBusinessMode } from "@/mocks/modeStore";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import type { City, HomeData } from "@/types/models";
import type { HomeService, MaybePromise } from "../types";

const cities = locations as City[];
const base = homeJson as HomeData;

function payload(cityId: string): HomeData {
  const city = cities.find((item) => item.id === cityId) ?? base.city;
  const nearbyBusinesses = base.nearbyBusinesses.map((item) => ({
    ...item,
    mode: readBusinessMode(item.id, item.mode ?? "booking"),
  }));
  const data: HomeData = { ...base, city, nearbyBusinesses };
  // The seed only has businesses in the seeded city (CUS-5).
  if (cityId !== base.city.id) data.nearbyBusinesses = [];
  if (readScenario() === "empty") {
    return { ...data, categories: [], nearbyBusinesses: [], hasUnreadNotifications: false };
  }
  return data;
}

export const mockHomeService: HomeService = {
  getHome(cityId: string): MaybePromise<HomeData> {
    if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
    if (readScenario() === "slow") return scenarioDelay().then(() => payload(cityId));
    return payload(cityId);
  },
};
