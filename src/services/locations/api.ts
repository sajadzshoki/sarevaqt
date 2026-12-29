import type { City, Neighborhood, Province } from "@/types/models";
import type { LocationService } from "../types";
import { apiRequest } from "../http";

export const apiLocationService: LocationService = {
  listProvinces(): Promise<Province[]> {
    return apiRequest("/locations/provinces");
  },

  listCities(): Promise<City[]> {
    return apiRequest("/locations/cities");
  },

  listNeighborhoods(cityId: string): Promise<Neighborhood[]> {
    return apiRequest(`/locations/neighborhoods?cityId=${encodeURIComponent(cityId)}`);
  },
};
