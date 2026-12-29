import {
  backfillFoundingPlaces,
  foundingSettingsFor,
  isFoundingBusiness,
} from "@/lib/founding";
import { listBusinessDetails } from "./businessDirectory";
import { readPolicy } from "./policyStore";
import { scenarioNow } from "./scenario";
import { readJson, writeJson } from "./store";
import type { FoundingRecord } from "@/types/models";

/** Persisted founding places (D144); read-modify-write is synchronous = atomic in the mock. */
const KEY = "foundingBusinesses";

export function readFoundingRecords(): FoundingRecord[] {
  const stored = readJson<FoundingRecord[] | null>(KEY, null);
  return Array.isArray(stored) ? stored : [];
}

export function writeFoundingRecords(records: FoundingRecord[]): void {
  writeJson(KEY, records);
}

/**
 * Fill any missing founding places from the currently approved businesses
 * in approval order. Idempotent and permanent: existing records (including
 * founders whose category/status changed since) are never rewritten.
 */
export function ensureFoundingBackfill(): FoundingRecord[] {
  const settings = foundingSettingsFor(readPolicy());
  const current = readFoundingRecords();
  const next = backfillFoundingPlaces(
    current,
    listBusinessDetails(),
    settings,
    scenarioNow().toISOString(),
  );
  if (next.length !== current.length) writeFoundingRecords(next);
  return next;
}

/** Central founding lookup (D144): run the backfill first so reads are complete. */
export function foundingRecordFor(businessId: string): FoundingRecord | null {
  return isFoundingBusiness(ensureFoundingBackfill(), businessId);
}

export function foundingRankFor(businessId: string): number | undefined {
  return foundingRecordFor(businessId)?.rank;
}
