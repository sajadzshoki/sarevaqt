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
