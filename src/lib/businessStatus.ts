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

type BookableBusiness = Pick<BusinessDetail, "status" | "mode"> &
  Partial<Pick<BusinessDetail, "services" | "scheduleRules">>;

/**
 * Booking is a service invariant, not merely a hidden button in the mobile UI.
 * Full business records must have at least one active service and active hour;
 * the optional collections keep legacy lightweight projections compatible.
 */
export function canBookBusiness(business: BookableBusiness): boolean {
  const hasService = business.services === undefined
    || business.services.some((service) => service.active === true && (service.durationMinutes ?? 0) > 0);
  const hasHours = business.scheduleRules === undefined
    || business.scheduleRules.some((rule) => rule.active !== false && rule.startMinute < rule.endMinute);
  return isBusinessVisible(business)
    && (business.mode ?? "booking") === "booking"
    && hasService
    && hasHours;
}

export function assertBookableBusiness(business: BookableBusiness): void {
  if (!canBookBusiness(business)) throw new Error("booking:business_not_approved");
}
