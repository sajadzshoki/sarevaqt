import locations from "@/mocks/locations.json";
import neighborhoods from "@/mocks/neighborhoods.json";
import { readScenario, scenarioDelay } from "@/mocks/scenario";
import type { City, Neighborhood } from "@/types/models";
import type { LocationService, MaybePromise } from "../types";

function withScenario<T>(load: () => T): MaybePromise<T> {
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

export const mockLocationService: LocationService = {
  listCities(): MaybePromise<City[]> {
    return withScenario(() => (readScenario() === "empty" ? [] : (locations as City[])));
  },

  listNeighborhoods(cityId: string): MaybePromise<Neighborhood[]> {
    return withScenario(() =>
      readScenario() === "empty"
        ? []
        : (neighborhoods as Neighborhood[]).filter((item) => item.cityId === cityId),
    );
  },
};
