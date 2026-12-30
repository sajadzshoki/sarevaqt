import type { Neighborhood } from "@/types/models";

/** Neighborhood is required only when the selected city has active neighborhoods. */
export function cityHasActiveNeighborhoods(
  cityId: string,
  neighborhoods: readonly Pick<Neighborhood, "cityId" | "active">[],
): boolean {
  return neighborhoods.some((item) => item.cityId === cityId && item.active !== false);
}

export function neighborhoodRequired(
  cityId: string,
  neighborhoodId: string | null | undefined,
  neighborhoods: readonly Pick<Neighborhood, "cityId" | "active">[],
): boolean {
  return cityHasActiveNeighborhoods(cityId, neighborhoods) && !neighborhoodId;
}
