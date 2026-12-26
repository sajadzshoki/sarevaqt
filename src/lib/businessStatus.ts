import type { BusinessDetail, BusinessStatus, LegacyBusinessStatus } from "@/types/models";

/** Migrate the old active/inactive mock vocabulary without weakening new writes. */
export function businessStatus(value: BusinessStatus | LegacyBusinessStatus | undefined): BusinessStatus {
  if (value === "active") return "approved";
  if (value === "inactive") return "suspended";
  return value ?? "approved";
}

/** Public discovery and direct links are visible only for approved businesses. */
export function isBusinessVisible(business: Pick<BusinessDetail, "status">): boolean {
  return businessStatus(business.status) === "approved";
}

/** Booking is a service invariant, not merely a hidden button in the mobile UI. */
export function canBookBusiness(business: Pick<BusinessDetail, "status" | "mode">): boolean {
  return isBusinessVisible(business) && (business.mode ?? "booking") === "booking";
}

export function assertBookableBusiness(business: Pick<BusinessDetail, "status" | "mode">): void {
  if (!canBookBusiness(business)) throw new Error("booking:business_not_approved");
}
