import { readJson, writeJson } from "./store";
import { scenarioNow } from "./scenario";
import { listMockAccounts } from "./authAccounts";
import { listBusinessDetails } from "./businessDirectory";
import { readBookings } from "./bookingStore";
import {
  deterministicReferralCode,
  isValidReferralCodeFormat,
  normalizeReferralCode,
  randomReferralCode,
} from "@/lib/referral";
import type { ReferralOwnerKind, ReferralRecord } from "@/types/models";

/**
 * Mock persistence for referrals (REF-1, D137). Records live under the
 * `sarvaght:referrals` key; when nothing was ever stored, a small demo seed
 * (ali invited two customers, aria-beauty brought two) keeps the invite and
 * admin screens truthful without inventing phone numbers. Writing an explicit
 * array (including empty) replaces the seed, which is how tests isolate.
 */
export interface ReferralOwner {
  kind: ReferralOwnerKind;
  id: string;
  name: string;
  code: string;
}

let referralSequence = 0;

export function nextReferralId(): string {
  referralSequence += 1;
  return `referral-${Date.now()}-${referralSequence}`;
}

function seedRecords(directory: Map<string, ReferralOwner>): ReferralRecord[] {
  const codeFor = (kind: ReferralOwnerKind, id: string): string =>
    [...directory.values()].find((owner) => owner.kind === kind && owner.id === id)?.code ?? "";
  return [
    {
      id: "referral-seed-ali-1", code: codeFor("user", "customer-ali"),
      referrerKind: "user", referrerId: "customer-ali", inviteeUserId: "admin-customer-065",
      status: "registered", createdAt: "2025-12-02T10:00:00+03:30",
    },
    {
      id: "referral-seed-ali-2", code: codeFor("user", "customer-ali"),
      referrerKind: "user", referrerId: "customer-ali", inviteeUserId: "admin-customer-066",
      status: "qualified", createdAt: "2025-12-04T10:00:00+03:30",
      qualifiedAt: "2025-12-06T10:00:00+03:30", qualifyingBookingId: "booking-seed-ali-invitee",
    },
    {
      id: "referral-seed-aria-1", code: codeFor("business", "aria-beauty"),
      referrerKind: "business", referrerId: "aria-beauty", inviteeUserId: "admin-customer-067",
      status: "registered", createdAt: "2025-12-03T10:00:00+03:30",
    },
    {
      id: "referral-seed-aria-2", code: codeFor("business", "aria-beauty"),
      referrerKind: "business", referrerId: "aria-beauty", inviteeUserId: "admin-customer-068",
      status: "qualified", createdAt: "2025-12-05T10:00:00+03:30",
      qualifiedAt: "2025-12-07T10:00:00+03:30", qualifyingBookingId: "booking-seed-aria-invitee",
    },
  ];
}

/**
 * The single code namespace: every user and business code, resolved in a
 * stable order (accounts in list order, then businesses). A business whose
 * directory code collides with a user code is re-salted here so a code always
 * resolves to exactly one owner; seeded pools are disjoint in practice.
 */
export function referralCodeDirectory(): Map<string, ReferralOwner> {
  const directory = new Map<string, ReferralOwner>();
  const taken = new Set<string>();
  for (const account of listMockAccounts()) {
    const code = account.referralCode ?? "";
    if (!code) continue;
    taken.add(code);
    directory.set(code, { kind: "user", id: account.id, name: account.name, code });
  }
  for (const business of listBusinessDetails()) {
    const existing = business.referralCode ? normalizeReferralCode(business.referralCode) : "";
    const code = isValidReferralCodeFormat(existing) && !taken.has(existing)
      ? existing
      : deterministicReferralCode(`business:${business.id}`, taken);
    taken.add(code);
    directory.set(code, { kind: "business", id: business.id, name: business.name, code });
  }
  return directory;
}

export function referralOwnerByCode(code: string): ReferralOwner | null {
  return referralCodeDirectory().get(normalizeReferralCode(code)) ?? null;
}

export function referralCodeForOwner(kind: ReferralOwnerKind, id: string): string {
  for (const owner of referralCodeDirectory().values()) {
    if (owner.kind === kind && owner.id === id) return owner.code;
  }
  return "";
}

/** Random unique code for a newly created account/business. */
export function newUniqueReferralCode(): string {
  return randomReferralCode(new Set(referralCodeDirectory().keys()));
}

function userOwnsBusiness(userId: string, businessId: string): boolean {
  const account = listMockAccounts().find((item) => item.id === userId);
  if (account?.role === "business" && account.businessId === businessId) return true;
  return listBusinessDetails().some((business) => business.id === businessId && business.ownerId === userId);
}

export function readReferralRecords(): ReferralRecord[] {
  const stored = readJson<ReferralRecord[] | null>("referrals", null);
  if (Array.isArray(stored)) return stored;
  return seedRecords(referralCodeDirectory());
}

export function writeReferralRecords(records: readonly ReferralRecord[]): void {
  writeJson("referrals", [...records]);
}

export type ApplyReferralFailure = "invalid_code" | "self_referral" | "already_referred" | "too_late";
export type ApplyReferralOutcome =
  | { ok: true; record: ReferralRecord }
  | { ok: false; reason: ApplyReferralFailure };

/**
 * The one entry rule (D137): format + existence, no self-referral (own user
 * code or own business's code), entered once per invitee, and only before the
 * invitee's first booking. Pure check-then-write over the mock stores; the
 * API server enforces the same rules transactionally.
 */
export function applyReferralCodeForUser(inviteeUserId: string, rawCode: string): ApplyReferralOutcome {
  const code = normalizeReferralCode(rawCode);
  if (!isValidReferralCodeFormat(code)) return { ok: false, reason: "invalid_code" };
  const owner = referralCodeDirectory().get(code);
  if (!owner) return { ok: false, reason: "invalid_code" };
  const isSelf = owner.kind === "user"
    ? owner.id === inviteeUserId
    : userOwnsBusiness(inviteeUserId, owner.id);
  if (isSelf) return { ok: false, reason: "self_referral" };
  const records = readReferralRecords();
  if (records.some((record) => record.inviteeUserId === inviteeUserId)) {
    return { ok: false, reason: "already_referred" };
  }
  if (readBookings().some((booking) => booking.customerId === inviteeUserId)) {
    return { ok: false, reason: "too_late" };
  }
  const record: ReferralRecord = {
    id: nextReferralId(),
    code,
    referrerKind: owner.kind,
    referrerId: owner.id,
    inviteeUserId,
    status: "registered",
    createdAt: scenarioNow().toISOString(),
  };
  writeReferralRecords([...records, record]);
  return { ok: true, record };
}

export function accountDisplayName(userId: string): string {
  return listMockAccounts().find((account) => account.id === userId)?.name ?? "";
}

export function ownerDisplayName(kind: ReferralOwnerKind, id: string): string {
  if (kind === "user") return accountDisplayName(id);
  return listBusinessDetails().find((business) => business.id === id)?.name ?? "";
}
