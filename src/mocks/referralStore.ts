import { readJson, writeJson } from "./store";
import { shiftSeedIso } from "./bookingFixtures";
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
import { referralSettingsFor, referralTermsFromSettings, type ReferralRewardSettings } from "@/lib/referral";
import { readPolicy } from "./policyStore";
import type { ReferralCoupon, ReferralOwnerKind, ReferralRecord } from "@/types/models";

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
      status: "registered", createdAt: shiftSeedIso("2025-12-02T10:00:00+03:30"),
    },
    {
      id: "referral-seed-ali-2", code: codeFor("user", "customer-ali"),
      referrerKind: "user", referrerId: "customer-ali", inviteeUserId: "admin-customer-066",
      status: "qualified", createdAt: shiftSeedIso("2025-12-04T10:00:00+03:30"),
      qualifiedAt: shiftSeedIso("2025-12-06T10:00:00+03:30"), qualifyingBookingId: "booking-seed-ali-invitee",
    },
    {
      id: "referral-seed-aria-1", code: codeFor("business", "aria-beauty"),
      referrerKind: "business", referrerId: "aria-beauty", inviteeUserId: "admin-customer-067",
      status: "registered", createdAt: shiftSeedIso("2025-12-03T10:00:00+03:30"),
    },
    {
      id: "referral-seed-aria-2", code: codeFor("business", "aria-beauty"),
      referrerKind: "business", referrerId: "aria-beauty", inviteeUserId: "admin-customer-068",
      status: "qualified", createdAt: shiftSeedIso("2025-12-05T10:00:00+03:30"),
      qualifiedAt: shiftSeedIso("2025-12-07T10:00:00+03:30"), qualifyingBookingId: "booking-seed-aria-invitee",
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
  // D141: manual bookings never block a referral code — only a prior
  // online booking makes it too late (matches REF-1's "before the first
  // booking" rule and the online-only qualification in D138).
  if (readBookings().some((booking) => booking.customerId === inviteeUserId && booking.source === "online")) {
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

let couponSequence = 0;

export function nextCouponId(): string {
  couponSequence += 1;
  return `coupon-${Date.now()}-${couponSequence}`;
}

function seedCoupons(): ReferralCoupon[] {
  // Ali's second seeded invite qualified on 2025-12-06, which minted his one
  // coupon under the terms in force then (the policy.json defaults).
  return [{
    id: "coupon-seed-ali-1",
    userId: "customer-ali",
    status: "available",
    terms: referralTermsFromSettings(referralSettingsFor(readPolicy())),
    issuedAt: shiftSeedIso("2025-12-06T10:00:00+03:30"),
  }];
}

export function readReferralCoupons(): ReferralCoupon[] {
  const stored = readJson<ReferralCoupon[] | null>("referralCoupons", null);
  if (Array.isArray(stored)) return stored;
  return seedCoupons();
}

export function writeReferralCoupons(coupons: readonly ReferralCoupon[]): void {
  writeJson("referralCoupons", [...coupons]);
}

export function listCouponsForUser(userId: string): ReferralCoupon[] {
  return readReferralCoupons()
    .filter((coupon) => coupon.userId === userId)
    .sort((a, b) => a.issuedAt.localeCompare(b.issuedAt));
}

/** B1 (D138): only users who do not own a business earn referral rewards. */
export function userOwnsAnyBusiness(userId: string): boolean {
  const account = listMockAccounts().find((item) => item.id === userId);
  if (account?.role === "business" && account.businessId) return true;
  return listBusinessDetails().some((business) => business.ownerId === userId);
}

function qualifiedCountForReferrer(records: readonly ReferralRecord[], referrerId: string): number {
  return records.filter(
    (record) => record.referrerKind === "user" && record.referrerId === referrerId && record.status === "qualified",
  ).length;
}

/**
 * Mint at most one coupon per qualification event while the referrer is under
 * the per-user cap, rewards are enabled, the threshold is met, and the
 * referrer does not own a business. Returns the minted coupon or null.
 */
export function maybeMintCouponForReferrer(
  referrerId: string,
  settings: ReferralRewardSettings,
  nowIso: string,
): ReferralCoupon | null {
  if (!settings.enabled || settings.maxCouponsPerUser <= 0) return null;
  if (userOwnsAnyBusiness(referrerId)) return null;
  if (qualifiedCountForReferrer(readReferralRecords(), referrerId) < settings.requiredInvites) return null;
  const coupons = readReferralCoupons();
  if (coupons.filter((coupon) => coupon.userId === referrerId).length >= settings.maxCouponsPerUser) return null;
  const coupon: ReferralCoupon = {
    id: nextCouponId(),
    userId: referrerId,
    status: "available",
    terms: referralTermsFromSettings(settings),
    issuedAt: nowIso,
  };
  writeReferralCoupons([...coupons, coupon]);
  return coupon;
}

/**
 * Qualify the invitee's registered referral when their first online booking
 * completes (D138). Idempotent: only a `registered` record flips, at most
 * once per invitee. Returns the updated record (and any minted coupon) or
 * null when the invitee has no pending referral.
 */
export function qualifyInvitee(
  inviteeUserId: string,
  bookingId: string,
  settings: ReferralRewardSettings,
  nowIso: string,
): { record: ReferralRecord; coupon: ReferralCoupon | null } | null {
  const records = readReferralRecords();
  const index = records.findIndex(
    (record) => record.inviteeUserId === inviteeUserId && record.status === "registered",
  );
  if (index < 0) return null;
  const record: ReferralRecord = {
    ...records[index],
    status: "qualified",
    qualifiedAt: nowIso,
    qualifyingBookingId: bookingId,
  };
  const next = [...records];
  next[index] = record;
  writeReferralRecords(next);
  const coupon = record.referrerKind === "user"
    ? maybeMintCouponForReferrer(record.referrerId, settings, nowIso)
    : null;
  return { record, coupon };
}

/** Attach an available coupon to a new booking; throws when it cannot be used. */
export function attachCoupon(
  couponId: string,
  userId: string,
  bookingId: string,
  discountAmount: number,
  nowIso: string,
): ReferralCoupon {
  const coupons = readReferralCoupons();
  const index = coupons.findIndex((coupon) => coupon.id === couponId);
  const coupon = index >= 0 ? coupons[index] : undefined;
  if (!coupon || coupon.userId !== userId || coupon.status !== "available") {
    throw new Error("referral:coupon_unavailable");
  }
  const updated: ReferralCoupon = {
    ...coupon,
    status: "used",
    usedBookingId: bookingId,
    usedAt: nowIso,
    discountAmount,
  };
  const next = [...coupons];
  next[index] = updated;
  writeReferralCoupons(next);
  return updated;
}

/** Return the coupon attached to a booking (full refund / business cancel) for reuse. */
export function restoreCouponForBooking(bookingId: string, nowIso: string): boolean {
  const coupons = readReferralCoupons();
  const index = coupons.findIndex(
    (coupon) => coupon.status === "used" && coupon.usedBookingId === bookingId,
  );
  if (index < 0) return false;
  const next = [...coupons];
  next[index] = {
    ...coupons[index],
    status: "available",
    usedBookingId: undefined,
    discountAmount: undefined,
    restoredAt: nowIso,
  };
  writeReferralCoupons(next);
  return true;
}

/**
 * Release coupons still attached to expired checkout holds (the customer
 * never paid). The real API does this from the checkout-release job; the mock
 * lazily applies the same rule whenever coupons are read or attached.
 */
export function releaseExpiredCheckoutCoupons(now: Date | string): void {
  const nowMs = new Date(now).getTime();
  if (!Number.isFinite(nowMs)) return;
  const bookings = readBookings();
  for (const coupon of readReferralCoupons()) {
    if (coupon.status !== "used" || !coupon.usedBookingId) continue;
    const booking = bookings.find((item) => item.id === coupon.usedBookingId);
    if (!booking || booking.status !== "checkout") continue;
    const expiry = booking.paymentExpiresAt ? new Date(booking.paymentExpiresAt).getTime() : Number.NaN;
    if (Number.isFinite(expiry) && nowMs >= expiry) restoreCouponForBooking(booking.id, new Date(nowMs).toISOString());
  }
}

export function accountDisplayName(userId: string): string {
  return listMockAccounts().find((account) => account.id === userId)?.name ?? "";
}

export function ownerDisplayName(kind: ReferralOwnerKind, id: string): string {
  if (kind === "user") return accountDisplayName(id);
  return listBusinessDetails().find((business) => business.id === id)?.name ?? "";
}
