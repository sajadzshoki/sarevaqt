import baseJson from "./business.json";
import showcaseJson from "./business-showcase.json";
import extraJson from "./business-extra.json";
import { readBusinessDetailOverride, readCustomBusinesses } from "./businessStore";
import { generatedBusinesses } from "./adminDataset";
import { businessStatus } from "@/lib/businessStatus";
import type { BusinessDetail } from "@/types/models";

const details = [baseJson, showcaseJson, ...extraJson] as BusinessDetail[];

export function listBusinessDetails(): BusinessDetail[] {
  return [...details, ...generatedBusinesses(), ...readCustomBusinesses()].map((base) => {
    const override = readBusinessDetailOverride(base.id);
    const merged = { ...base, ...override };
    return {
      ...merged,
      // Dynamic collections are always read from their current stores by the service layer.
      bookings: base.bookings,
      reviews: base.reviews,
      serverTime: base.serverTime,
      status: businessStatus(merged.status),
    };
  });
}

export function findBusinessDetail(id: string): BusinessDetail | null {
  return listBusinessDetails().find((item) => item.id === id) ?? null;
}
