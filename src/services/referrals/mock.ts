import { readJson } from "@/mocks/store";
import { readScenario, scenarioDelay, scenarioNow } from "@/mocks/scenario";
import { findBusinessDetail } from "@/mocks/businessDirectory";
import { readBookings } from "@/mocks/bookingStore";
import { readLedgerEntries } from "@/mocks/ledgerStore";
import { readPolicy } from "@/mocks/policyStore";
import {
  accountDisplayName,
  applyReferralCodeForUser,
  listCouponsForUser,
  ownerDisplayName,
  readReferralCoupons,
  readReferralRecords,
  referralCodeForOwner,
  referralOwnerByCode,
  releaseExpiredCheckoutCoupons,
  userOwnsAnyBusiness,
} from "@/mocks/referralStore";
import { requireAdmin } from "../admin/shared";
import { guestSession } from "../session/defaults";
import { isValidReferralCodeFormat, normalizeReferralCode, referralSettingsFor } from "@/lib/referral";
import type { ReferralCoupon, Session } from "@/types/models";
import type {
  AdminReferralCount,
  AdminReferralFilters,
  AdminReferralRecord,
  BusinessReferralInfo,
  MaybePromise,
  MyReferralCoupon,
  MyReferralInvite,
  ReferralPreview,
  ReferralService,
} from "../types";

function withScenario<T>(load: () => T): MaybePromise<T> {
  if (readScenario() === "error") return Promise.reject(new Error("scenario: error"));
  if (readScenario() === "slow") return scenarioDelay().then(load);
  return load();
}

function currentSession(): Session {
  return readJson<Session>("session", guestSession());
}

function requireUser(): Session {
  const session = currentSession();
  if (!session.userId || session.role === "guest") throw new Error("auth:login_required");
  return session;
}

function ownsBusiness(session: Session, businessId: string): boolean {
  if (session.role === "admin") return true;
  if (session.role === "business" && session.businessId === businessId) return true;
  const detail = findBusinessDetail(businessId);
  return Boolean(detail && session.userId && detail.ownerId === session.userId);
}

export const mockReferralService: ReferralService = {
  previewCode(code: string): MaybePromise<ReferralPreview> {
    return withScenario(() => {
      if (!isValidReferralCodeFormat(code)) return { valid: false };
      const owner = referralOwnerByCode(code);
      if (!owner) return { valid: false };
      return { valid: true, referrerKind: owner.kind, referrerName: owner.name || undefined };
    });
  },

  applyCode(code: string) {
    return withScenario(() => {
      const session = requireUser();
      const outcome = applyReferralCodeForUser(session.userId!, code);
      return outcome.ok ? { ok: true } : { ok: false, reason: outcome.reason };
    });
  },

  getMine(): MaybePromise<MyReferralInvite> {
    return withScenario(() => {
      const session = requireUser();
      const userId = session.userId!;
      releaseExpiredCheckoutCoupons(scenarioNow());
      const records = readReferralRecords();
      const mine = records.filter((record) => record.inviteeUserId === userId);
      const invitedRecords = records
        .filter((record) => record.referrerKind === "user" && record.referrerId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const referrerRecord = mine[0];
      const settings = referralSettingsFor(readPolicy());
      const toCouponDto = (coupon: ReferralCoupon): MyReferralCoupon => ({
        id: coupon.id,
        status: coupon.status,
        discountPercent: coupon.terms.discountPercent,
        maxDiscountAmount: coupon.terms.maxDiscountAmount,
        limitToCommission: coupon.terms.limitToCommission,
        issuedAt: coupon.issuedAt,
        discountAmount: coupon.discountAmount,
        usedBookingId: coupon.usedBookingId,
        restoredAt: coupon.restoredAt,
      });
      const coupons = listCouponsForUser(userId).map(toCouponDto);
      return {
        code: referralCodeForOwner("user", userId),
        invited: invitedRecords.map((record) => ({
          userId: record.inviteeUserId,
          name: accountDisplayName(record.inviteeUserId),
          status: record.status,
          createdAt: record.createdAt,
          qualifiedAt: record.qualifiedAt,
        })),
        referrer: referrerRecord
          ? {
              kind: referrerRecord.referrerKind,
              name: ownerDisplayName(referrerRecord.referrerKind, referrerRecord.referrerId),
              code: referrerRecord.code,
            }
          : null,
        canEnterCode: !referrerRecord
          && !readBookings().some((booking) => booking.customerId === userId),
        referralCount: invitedRecords.length,
        qualifiedCount: invitedRecords.filter((record) => record.status === "qualified").length,
        rewardsEnabled: settings.enabled,
        requiredInvites: settings.requiredInvites,
        maxCouponsPerUser: settings.maxCouponsPerUser,
        rewardsEligible: !userOwnsAnyBusiness(userId),
        coupons,
        availableCoupon: coupons.find((coupon) => coupon.status === "available") ?? null,
      };
    });
  },

  getForBusiness(businessId: string): MaybePromise<BusinessReferralInfo> {
    return withScenario(() => {
      const session = requireUser();
      if (!ownsBusiness(session, businessId)) throw new Error("business:forbidden");
      const records = readReferralRecords().filter(
        (record) => record.referrerKind === "business" && record.referrerId === businessId,
      );
      return {
        code: referralCodeForOwner("business", businessId),
        referralCount: records.length,
        qualifiedCount: records.filter((record) => record.status === "qualified").length,
      };
    });
  },

  listAdmin(filters: AdminReferralFilters = {}): MaybePromise<AdminReferralRecord[]> {
    return withScenario(() => {
      requireAdmin();
      const query = normalizeReferralCode(filters.query ?? "").toLowerCase();
      return readReferralRecords()
        .map((record) => ({
          ...record,
          referrerName: ownerDisplayName(record.referrerKind, record.referrerId),
          inviteeName: accountDisplayName(record.inviteeUserId),
        }))
        .filter((record) => !filters.status || filters.status === "all" || record.status === filters.status)
        .filter((record) => !filters.referrerKind || filters.referrerKind === "all" || record.referrerKind === filters.referrerKind)
        .filter((record) => !query
          || record.referrerName.toLowerCase().includes(query)
          || record.inviteeName.toLowerCase().includes(query)
          || record.code.toLowerCase().includes(query))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    });
  },

  listAdminCounts(): MaybePromise<AdminReferralCount[]> {
    return withScenario(() => {
      requireAdmin();
      const groups = new Map<string, AdminReferralCount>();
      for (const record of readReferralRecords()) {
        const key = `${record.referrerKind}:${record.referrerId}`;
        const current = groups.get(key) ?? {
          kind: record.referrerKind,
          id: record.referrerId,
          name: ownerDisplayName(record.referrerKind, record.referrerId),
          code: referralCodeForOwner(record.referrerKind, record.referrerId),
          total: 0,
          qualified: 0,
        };
        current.total += 1;
        if (record.status === "qualified") current.qualified += 1;
        groups.set(key, current);
      }
      return [...groups.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
    });
  },

  getAdminCoupons() {
    return withScenario(() => {
      requireAdmin();
      releaseExpiredCheckoutCoupons(scenarioNow());
      const coupons = readReferralCoupons()
        .map((coupon) => ({
          id: coupon.id,
          userId: coupon.userId,
          userName: accountDisplayName(coupon.userId),
          status: coupon.status,
          discountPercent: coupon.terms.discountPercent,
          maxDiscountAmount: coupon.terms.maxDiscountAmount,
          limitToCommission: coupon.terms.limitToCommission,
          issuedAt: coupon.issuedAt,
          usedBookingId: coupon.usedBookingId,
          discountAmount: coupon.discountAmount,
          restoredAt: coupon.restoredAt,
        }))
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
      // Append-only truth: payment subsidies minus refund-time reversals.
      const subsidyTotal = -readLedgerEntries()
        .filter((entry) => entry.type === "referral_subsidy" && entry.status === "settled")
        .reduce((total, entry) => total + entry.amount, 0);
      return { coupons, subsidyTotal };
    });
  },
};

