import { searchDocument } from "./persian-search.js";

export const SERVICE_DURATION_MAX = 1440;
export const SERVICE_PRICE_MAX = 1_000_000_000;

export function activeCatalogFields(
  name: string,
  services: ReadonlyArray<{ name: string; active: boolean }>,
) {
  const active = services.filter((service) => service.active);
  return {
    serviceCount: active.length,
    searchText: searchDocument(name, active.map((service) => service.name)),
  };
}
