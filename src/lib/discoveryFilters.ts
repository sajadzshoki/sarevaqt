import type { AmenityKey, BusinessMode, DiscoveryFilters } from "@/types/models";

export const amenityKeys: AmenityKey[] = [
  "online_booking",
  "card_payment",
  "refreshments",
  "wifi",
  "parking",
];

/** Params owned by discovery filters; cityId is the preserved location scope. */
export const discoveryFilterParamKeys = [
  "q",
  "neighborhood",
  "category",
  "mode",
  "online",
  "minRating",
  "minReviews",
  "verified",
  "open",
  "amenities",
  "sort",
] as const;

function numberParam(params: URLSearchParams, key: string, integer = false): number | undefined {
  const raw = params.get(key);
  if (raw == null || raw === "") return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return undefined;
  return integer ? Math.floor(value) : value;
}

function modeParam(params: URLSearchParams): BusinessMode | undefined {
  const value = params.get("mode");
  if (value === "booking" || value === "showcase") return value;
  return params.get("online") === "true" ? "booking" : undefined;
}

/** Parse both current and legacy discovery URLs without trusting arbitrary values. */
export function parseDiscoveryFilters(
  params: URLSearchParams,
  cityId: string,
  lat?: number,
  lng?: number,
): DiscoveryFilters {
  const mode = modeParam(params);
  const amenities = (params.get("amenities") ?? "")
    .split(",")
    .filter((key): key is AmenityKey => amenityKeys.includes(key as AmenityKey));
  return {
    cityId,
    neighborhoodId: params.get("neighborhood") || undefined,
    query: params.get("q") || undefined,
    categoryId: params.get("category") || "all",
    mode,
    onlineBooking: mode ? mode === "booking" : params.get("online") === "true" ? true : undefined,
    minRating: numberParam(params, "minRating"),
    minReviews: numberParam(params, "minReviews", true),
    verified: params.get("verified") === "true" ? true : undefined,
    open: params.get("open") === "true" ? true : undefined,
    amenities: amenities.length ? [...new Set(amenities)] : undefined,
    sort: params.get("sort") === "distance" ? "distance" : "rating",
    lat,
    lng,
  };
}

/** Apply a draft to a URL while preserving the city scope and unrelated params. */
export function discoveryFiltersToParams(
  filters: DiscoveryFilters,
  current: URLSearchParams,
): URLSearchParams {
  const params = new URLSearchParams(current);
  for (const key of discoveryFilterParamKeys) params.delete(key);
  params.set("cityId", filters.cityId);
  if (filters.query) params.set("q", filters.query);
  if (filters.neighborhoodId) params.set("neighborhood", filters.neighborhoodId);
  if (filters.categoryId && filters.categoryId !== "all") params.set("category", filters.categoryId);
  if (filters.mode) params.set("mode", filters.mode);
  else if (filters.onlineBooking) params.set("online", "true");
  if (filters.minRating != null) params.set("minRating", String(filters.minRating));
  if (filters.minReviews != null) params.set("minReviews", String(filters.minReviews));
  if (filters.verified) params.set("verified", "true");
  if (filters.open) params.set("open", "true");
  if (filters.amenities?.length) params.set("amenities", filters.amenities.join(","));
  if (filters.sort === "distance") params.set("sort", "distance");
  return params;
}

export function clearDiscoveryFilterParams(current: URLSearchParams, cityId: string): URLSearchParams {
  const params = new URLSearchParams(current);
  for (const key of discoveryFilterParamKeys) params.delete(key);
  params.set("cityId", cityId);
  return params;
}
