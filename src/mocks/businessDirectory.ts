import baseJson from "./business.json";
import showcaseJson from "./business-showcase.json";
import extraJson from "./business-extra.json";
import { readBusinessDetailOverride, readCustomBusinesses } from "./businessStore";
import { generatedBusinesses } from "./adminDataset";
import { businessStatus } from "@/lib/businessStatus";
import { deterministicReferralCode, isValidReferralCodeFormat, normalizeReferralCode } from "@/lib/referral";
import type { BusinessDetail } from "@/types/models";

const details = [baseJson, showcaseJson, ...extraJson] as BusinessDetail[];

export function listBusinessDetails(): BusinessDetail[] {
  const mergedList = [...details, ...generatedBusinesses(), ...readCustomBusinesses()].map((base) => {
    const override = readBusinessDetailOverride(base.id);
    return { base, merged: { ...base, ...override } };
  });
  // REF-1 backfill: every business owns one stable code (same assignment rule
  // as accounts; the referral store cross-checks the shared namespace).
  const taken = new Set<string>();
  return mergedList.map(({ base, merged }) => {
    const existing = merged.referralCode ? normalizeReferralCode(merged.referralCode) : "";
    const referralCode = isValidReferralCodeFormat(existing) && !taken.has(existing)
      ? existing
      : deterministicReferralCode(`business:${merged.id}`, taken);
    taken.add(referralCode);
    return {
      ...merged,
      referralCode,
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
