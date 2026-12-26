import type { BusinessDetail } from "@/types/models";
import { readJson, writeJson } from "./store";

function key(businessId: string): string {
  return `business-detail:${businessId}`;
}

/** Persist editable business data, never dynamic bookings, reviews, mode or server time. */
export function writeBusinessDetail(detail: BusinessDetail): BusinessDetail {
  const editable: Partial<BusinessDetail> = { ...detail };
  delete editable.bookings;
  delete editable.reviews;
  delete editable.serverTime;
  delete editable.mode;
  writeJson(key(detail.id), editable);
  return detail;
}

export function readBusinessDetailOverride(businessId: string): Partial<BusinessDetail> | null {
  return readJson<Partial<BusinessDetail> | null>(key(businessId), null);
}

/** Owner-created businesses live in the same namespaced mock store as seeded overrides. */
export function readCustomBusinesses(): BusinessDetail[] {
  const stored = readJson<BusinessDetail[]>("customBusinesses", []);
  return Array.isArray(stored) ? stored : [];
}

export function writeCustomBusiness(detail: BusinessDetail): BusinessDetail {
  const current = readCustomBusinesses();
  const editable: BusinessDetail = { ...detail };
  delete editable.bookings;
  delete editable.reviews;
  delete editable.serverTime;
  const index = current.findIndex((item) => item.id === detail.id);
  const next = index >= 0
    ? current.map((item) => item.id === detail.id ? editable : item)
    : [...current, editable];
  writeJson("customBusinesses", next);
  writeBusinessDetail(detail);
  return detail;
}
