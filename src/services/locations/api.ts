import type { City, Neighborhood } from "@/types/models";
import type { LocationService } from "../types";

export const apiLocationService: LocationService = {
  async listCities(): Promise<City[]> {
    const response = await fetch("/api/locations/cities");
    if (!response.ok) throw new Error(`locations: ${response.status}`);
    return (await response.json()) as City[];
  },

  async listNeighborhoods(cityId: string): Promise<Neighborhood[]> {
    const response = await fetch(`/api/locations/neighborhoods?cityId=${encodeURIComponent(cityId)}`);
    if (!response.ok) throw new Error(`locations: ${response.status}`);
    return (await response.json()) as Neighborhood[];
  },
};
