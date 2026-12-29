import type { BusinessPackage, Entitlements, PackageDefinition, PackageLimits } from "@/types/models";

function isActive(assignment: BusinessPackage, serverTime: string): boolean {
  if (assignment.businessId == null || assignment.status !== "active") return false;
  const expires = Date.parse(assignment.expiresAt);
  const now = Date.parse(serverTime);
  if (!Number.isFinite(expires) || !Number.isFinite(now)) return false;
  return expires > now;
}

/**
 * Build the single entitlement view from active business assignments.
 * Numeric limits use the highest unlocked value, boolean flags are additive,
 * and string metadata is applied in assignment creation order.
 */
export function buildEntitlements(
  businessId: string,
  assignments: readonly BusinessPackage[],
  packages: readonly PackageDefinition[],
  serverTime: string,
  foundingRank?: number,
): Entitlements {
  const byId = new Map(packages.map((item) => [item.id, item]));
  const active = assignments
    .filter((assignment) => assignment.businessId === businessId && isActive(assignment, serverTime))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const features = new Set<string>();
  const limits: PackageLimits = {};
  for (const assignment of active) {
    const definition = byId.get(assignment.packageId);
    if (!definition) continue;
    for (const feature of definition.featureFlags) features.add(feature);
    for (const [key, value] of Object.entries(definition.limits)) {
      if (value === undefined) continue;
      const current = limits[key];
      if (typeof value === "number") {
        limits[key] = typeof current === "number" ? Math.max(current, value) : value;
      } else if (typeof value === "boolean") {
        limits[key] = current === true || value;
      } else {
        limits[key] = value;
      }
    }
  }
  return { businessId, features: [...features], limits, assignments: active, foundingRank };
}

export function hasEntitlement(entitlements: Entitlements, feature: string): boolean {
  return entitlements.features.includes(feature);
}

/** A missing numeric limit means unrestricted; a present limit is inclusive. */
export function withinEntitlementLimit(entitlements: Entitlements, key: string, value: number): boolean {
  const limit = entitlements.limits[key];
  return typeof limit !== "number" || value <= limit;
}
