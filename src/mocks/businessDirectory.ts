import baseJson from "./business.json";
import showcaseJson from "./business-showcase.json";
import extraJson from "./business-extra.json";
import { readBusinessDetailOverride, readCustomBusinesses } from "./businessStore";
import type { BusinessDetail } from "@/types/models";

const details = [baseJson, showcaseJson, ...extraJson] as BusinessDetail[];

export function listBusinessDetails(): BusinessDetail[] {
  return [...details, ...readCustomBusinesses()].map((base) => {
    const override = readBusinessDetailOverride(base.id);
    if (!override) return base;
    return {
      ...base,
      ...override,
      // Dynamic collections are always read from their current stores by the service layer.
      bookings: base.bookings,
      reviews: base.reviews,
      serverTime: base.serverTime,
    };
  });
}

export function findBusinessDetail(id: string): BusinessDetail | null {
  return listBusinessDetails().find((item) => item.id === id) ?? null;
}
