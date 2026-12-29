import { businessStatus } from "@/lib/businessStatus";
import type {
  BusinessDetail,
  FoundingRecord,
  PlatformPolicy,
} from "@/types/models";

/**
 * Founding-business program (FOUNDING, D144): the first approved businesses
 * per category hold a permanent ranked place. Pure logic lives here; the
 * mock store persists records and the API must assign atomically server-side.
 * No benefits attach yet — `isFoundingBusiness` is the single central check
 * future perks must go through.
 */

export const FOUNDING_DEFAULT_LIMIT = 100;

export interface FoundingSettings {
  enabled: boolean;
  limitPerCategory: number;
}

export function foundingSettingsFor(policy: PlatformPolicy): FoundingSettings {
  const limit = policy.foundingLimitPerCategory;
  return {
    enabled: policy.foundingEnabled ?? true,
    limitPerCategory: Number.isInteger(limit) && (limit as number) >= 1
      ? (limit as number)
      : FOUNDING_DEFAULT_LIMIT,
  };
}

/** The one central founding check (D144). */
export function isFoundingBusiness(
  records: readonly FoundingRecord[],
  businessId: string,
): FoundingRecord | null {
  return records.find((record) => record.businessId === businessId) ?? null;
}

/** Approval order: approvedAt, then createdAt, then id for timeless seeds. */
export function approvalOrderKey(business: BusinessDetail): string {
  return business.approvedAt ?? business.createdAt ?? "";
}

export function compareByApproval(a: BusinessDetail, b: BusinessDetail): number {
  const byTime = approvalOrderKey(a).localeCompare(approvalOrderKey(b));
  return byTime !== 0 ? byTime : a.id.localeCompare(b.id);
}

function nextRank(records: readonly FoundingRecord[], category: string): number {
  return records.filter((record) => record.category === category).length + 1;
}

/**
 * Assign a founding place to one newly approved business. Permanent and
 * idempotent: an existing record always wins (never a second place, never
 * re-ranked), a disabled program or a full category assigns nothing.
 */
export function assignFoundingPlace(
  records: readonly FoundingRecord[],
  business: BusinessDetail,
  settings: FoundingSettings,
  assignedAt: string,
): { records: FoundingRecord[]; record: FoundingRecord | null } {
  const existing = isFoundingBusiness(records, business.id);
  if (existing) return { records: [...records], record: existing };
  if (!settings.enabled || businessStatus(business.status) !== "approved") {
    return { records: [...records], record: null };
  }
  const rank = nextRank(records, business.category);
  if (rank > settings.limitPerCategory) return { records: [...records], record: null };
  const record: FoundingRecord = {
    businessId: business.id,
    category: business.category,
    rank,
    assignedAt,
  };
  return { records: [...records, record], record };
}

/**
 * Backfill every currently approved business in approval order (D144).
 * Runs only while the program is enabled; already-recorded founders keep
 * their frozen category/rank even if the business later changes category
 * or status — records are never removed or rewritten here.
 */
export function backfillFoundingPlaces(
  records: readonly FoundingRecord[],
  businesses: readonly BusinessDetail[],
  settings: FoundingSettings,
  assignedAt: string,
): FoundingRecord[] {
  if (!settings.enabled) return [...records];
  let current = [...records];
  const ordered = businesses
    .filter((business) => businessStatus(business.status) === "approved")
    .sort(compareByApproval);
  for (const business of ordered) {
    current = assignFoundingPlace(current, business, settings, assignedAt).records;
  }
  return current;
}
