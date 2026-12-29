import { readBusinessPackages, readPackages, writeBusinessPackages } from "@/mocks/packageStore";
import { scenarioNow } from "@/mocks/scenario";
import { buildEntitlements, withinEntitlementLimit } from "@/lib/entitlements";
import { foundingRankFor } from "@/mocks/foundingStore";
import type { BusinessPackage, Entitlements } from "@/types/models";

function expired(assignment: BusinessPackage, now: Date): boolean {
  const expires = Date.parse(assignment.expiresAt);
  return !Number.isFinite(expires) || expires <= now.getTime();
}

/** Refresh persisted assignment status without changing the stored expiry instant. */
export function currentAssignments(): BusinessPackage[] {
  const now = scenarioNow();
  const current = readBusinessPackages();
  const next = current.map((assignment) => ({
    ...assignment,
    status: assignment.status === "expired" || expired(assignment, now) ? "expired" as const : "active" as const,
  }));
  if (JSON.stringify(next) !== JSON.stringify(current)) writeBusinessPackages(next);
  return next;
}

/** One mock entitlement resolver shared by package reads and booking enforcement. */
export function resolveEntitlements(businessId: string): Entitlements {
  return buildEntitlements(
    businessId,
    currentAssignments(),
    readPackages(),
    scenarioNow().toISOString(),
    foundingRankFor(businessId),
  );
}

/**
 * Enforce the generic numeric limit at the booking boundary. A missing numeric
 * limit is unrestricted; package contents and feature flags remain admin data.
 */
export function bookingServiceLimitAllowed(businessId: string, serviceCount: number): boolean {
  return withinEntitlementLimit(resolveEntitlements(businessId), "maxServices", serviceCount);
}

export function assertBookingServiceLimit(businessId: string, serviceCount: number): void {
  if (!bookingServiceLimitAllowed(businessId, serviceCount)) {
    throw new Error("booking:entitlement_limit");
  }
}
