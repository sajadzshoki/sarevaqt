import { readAdminLocations } from "@/mocks/adminStore";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import type { City, Neighborhood, Province } from "@/types/models";
import type { LocationService, MaybePromise } from "../types";

function withScenario<T>(load: () => T): MaybePromise<T> {
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

export const mockLocationService: LocationService = {
  listProvinces(): MaybePromise<Province[]> {
    return withScenario(() => readScenario() === "empty"
      ? []
      : readAdminLocations().provinces.filter((item) => item.active !== false));
  },

  listCities(): MaybePromise<City[]> {
    return withScenario(() => readScenario() === "empty"
      ? []
      : readAdminLocations().cities.filter((item) => item.active !== false));
  },

  listNeighborhoods(cityId: string): MaybePromise<Neighborhood[]> {
    return withScenario(() => readScenario() === "empty"
      ? []
      : readAdminLocations().neighborhoods.filter((item) => item.cityId === cityId && item.active !== false));
  },
};
