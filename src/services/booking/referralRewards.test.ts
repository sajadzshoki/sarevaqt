import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBookingService } from "./mock";
import { mockReferralService } from "@/services/referrals/mock";
import { mockBusinessManagementService } from "@/services/management/mock";
import { readBookings, writeBookings, writePayments } from "@/mocks/bookingStore";
import { appendLedgerEntries, ensureLedgerForBookings, readLedgerEntries } from "@/mocks/ledgerStore";
import { readReferralCoupons, readReferralRecords, referralCodeForOwner } from "@/mocks/referralStore";
import { readJson, remove, writeJson } from "@/mocks/store";
import { paymentLedgerEntries, refundLedgerEntries, summarizeLedger } from "@/lib/ledger";
import { referralDiscountFor, referralSettingsFor } from "@/lib/referral";
import type {
  Booking,
  PlatformPolicy,
  ReferralCoupon,
  ReferralRecord,
  Session,
} from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const ali: Session = {
  role: "customer", userId: "customer-ali", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000001", name: "علی مشتری",
};
const ownerAria: Session = {
  role: "business", userId: "owner-aria", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000002", name: "صاحب سالن آریا", businessId: "aria-beauty",
};
const admin: Session = {
  role: "admin", userId: "admin-1", cityId: "tehran", citySelected: true,
  neighborhoodId: null, phone: "09120000004", name: "مدیر پلتفرم", adminAuthenticated: true,
};

const TERMS = { discountPercent: 20, maxDiscountAmount: null, limitToCommission: false, requiredInvites: 2 };

function record(
  id: string,
  referrerKind: ReferralRecord["referrerKind"],
  referrerId: string,
  inviteeUserId: string,
  status: ReferralRecord["status"] = "registered",
): ReferralRecord {
  return {
    id,
    code: referralCodeForOwner(referrerKind, referrerId),
    referrerKind,
    referrerId,
    inviteeUserId,
    status,
    createdAt: "2025-12-01T10:00:00+03:30",
    ...(status === "qualified"
      ? { qualifiedAt: "2025-12-02T10:00:00+03:30", qualifyingBookingId: "booking-earlier" }
      : {}),
  };
}

function coupon(patch: Partial<ReferralCoupon> = {}): ReferralCoupon {
  return {
    id: "coupon-test-1",
    userId: "customer-ali",
    status: "available",
    terms: { ...TERMS },
    issuedAt: "2025-12-05T10:00:00+03:30",
    ...patch,
  };
}

function booking(patch: Partial<Booking> = {}): Booking {
  return {
    id: "booking-reward",
    businessId: "aria-beauty",
    customerId: "customer-ali",
    customerName: "علی مشتری",
    customerPhone: "09120000001",
    serviceId: "svc-haircut",
    serviceIds: ["svc-haircut"],
    items: [],
    startsAt: "2025-12-13T10:00:00+03:30",
    endsAt: "2025-12-13T11:00:00+03:30",
    status: "confirmed",
    source: "online",
    serviceName: "کوتاهی و براشینگ",
    businessName: "سالن زیبایی آریا",
    businessCoverUrl: "/cover.jpg",
    serviceSnapshot: { id: "svc-haircut", name: "کوتاهی و براشینگ", durationMinutes: 60, price: 900000 },
    servicePrice: 900000,
    totalDurationMinutes: 60,
    totalPrice: 900000,
    depositAmount: 100000,
    paidTotal: 100000,
    balanceDueAtBusiness: 800000,
    createdAt: "2025-12-01T12:00:00+03:30",
    cancellationPolicy: { freeWindowHours: 6, depositRefundPercent: 25, noShowRefundPercent: 25 },
    commissionRate: 10,
    ...patch,
  };
}

function couponBooking(patch: Partial<Booking> = {}): Booking {
  return booking({
    referralCouponId: "coupon-test-1",
    referralDiscountAmount: 20000,
    referralSnapshot: { ...TERMS },
    paidTotal: 80000,
    ...patch,
  });
}

async function completeViaManagement(bookingId: string): Promise<Booking> {
  writeJson("session", ownerAria);
  await mockBusinessManagementService.updateBookingStatus("aria-beauty", bookingId, "in_progress");
  return mockBusinessManagementService.updateBookingStatus("aria-beauty", bookingId, "completed");
}

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("session", ali);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  remove("ledger"); // no stored ledger → readLedgerEntries rebuilds from bookings
  writeJson("referrals", []);
  writeJson("referralCoupons", []);
  writeBookings([]);
  writePayments([]);
});

afterEach(() => vi.unstubAllGlobals());

describe("referral discount calculation (D138)", () => {
  it("applies percent, optional toman cap, and optional commission limit in order", () => {
    expect(referralDiscountFor(100000, 10, { discountPercent: 20, maxDiscountAmount: null, limitToCommission: false })).toBe(20000);
    expect(referralDiscountFor(100000, 10, { discountPercent: 20, maxDiscountAmount: 5000, limitToCommission: false })).toBe(5000);
    expect(referralDiscountFor(100000, 10, { discountPercent: 20, maxDiscountAmount: null, limitToCommission: true })).toBe(10000);
    expect(referralDiscountFor(100000, 10, { discountPercent: 20, maxDiscountAmount: 5000, limitToCommission: true })).toBe(5000);
    expect(referralDiscountFor(0, 10, { discountPercent: 20, maxDiscountAmount: null, limitToCommission: false })).toBe(0);
    expect(referralDiscountFor(100000, 10, { discountPercent: 0, maxDiscountAmount: null, limitToCommission: false })).toBe(0);
    expect(referralDiscountFor(100000, 10, { discountPercent: 150, maxDiscountAmount: null, limitToCommission: false })).toBe(100000);
  });

  it("resolves legacy policies to the D138 defaults", () => {
    const settings = referralSettingsFor({} as PlatformPolicy);
    expect(settings).toMatchObject({
      enabled: true,
      discountPercent: 20,
      requiredInvites: 2,
      maxCouponsPerUser: 1,
      maxDiscountAmount: null,
      limitToCommission: false,
    });
  });
});

describe("coupon ledger entries (D138 example: deposit 100000, 20% coupon, 10% commission)", () => {
  it("books the subsidy separately so the platform net is -10000 while the business keeps 90000", () => {
    const entries = paymentLedgerEntries(couponBooking({ status: "checkout", paidTotal: 0 }), "2025-12-10T09:41:00+03:30");
    expect(entries.map((entry) => [entry.type, entry.amount])).toEqual([
      ["online_payment", 80000],
      ["commission", -10000],
      ["business_share", 90000],
      ["referral_subsidy", -20000],
    ]);
    const summary = summarizeLedger(entries, "2025-12-10T09:41:00+03:30", "all");
    expect(summary).toMatchObject({
      onlinePayments: 80000,
      commission: 10000,
      referralSubsidy: -20000,
      netCommission: -10000,
      businessShare: 90000,
    });
  });

  it("keeps ordinary bookings on the pre-existing entry shapes", () => {
    const entries = paymentLedgerEntries(booking({ status: "checkout" }), "2025-12-10T09:41:00+03:30");
    expect(entries.map((entry) => [entry.type, entry.amount])).toEqual([
      ["online_payment", 100000],
      ["commission", -10000],
      ["business_share", 90000],
    ]);
    expect(refundLedgerEntries(booking(), 25000, "2025-12-12T09:00:00+03:30").map((entry) => [entry.type, entry.amount])).toEqual([
      ["refund", -25000],
      ["commission_reversal", 2500],
      ["business_share", -22500],
    ]);
  });
});

describe("qualification and coupon minting (REF-2)", () => {
  it("qualifies on the first completed online booking and mints once at the threshold", async () => {
    writeJson("referrals", [
      record("r1", "user", "customer-ali", "invitee-1"),
      record("r2", "user", "customer-ali", "invitee-2"),
      record("r3", "user", "customer-ali", "invitee-3"),
    ]);
    writeBookings([
      booking({ id: "b1", customerId: "invitee-1" }),
      booking({ id: "b2", customerId: "invitee-2" }),
      booking({ id: "b3", customerId: "invitee-3" }),
    ]);

    await completeViaManagement("b1");
    expect(readReferralRecords().find((item) => item.id === "r1")).toMatchObject({
      status: "qualified", qualifyingBookingId: "b1",
    });
    expect(readReferralCoupons()).toEqual([]);

    await completeViaManagement("b2");
    const minted = readReferralCoupons();
    expect(minted).toHaveLength(1);
    expect(minted[0]).toMatchObject({
      userId: "customer-ali",
      status: "available",
      terms: { discountPercent: 20, maxDiscountAmount: null, limitToCommission: false, requiredInvites: 2 },
    });

    // A third qualification must not mint a second coupon (default cap of 1).
    await completeViaManagement("b3");
    expect(readReferralCoupons()).toHaveLength(1);

    // Re-completing an already qualified invitee is a no-op for the record.
    const again = booking({ id: "b1-second", customerId: "invitee-1", startsAt: "2025-12-14T10:00:00+03:30" });
    writeBookings([...readBookings(), again]);
    await completeViaManagement("b1-second");
    expect(readReferralRecords().find((item) => item.id === "r1")?.qualifyingBookingId).toBe("b1");
    expect(readReferralCoupons()).toHaveLength(1);

    writeJson("session", ali);
    const mine = await mockReferralService.getMine();
    expect(mine).toMatchObject({
      qualifiedCount: 3,
      requiredInvites: 2,
      rewardsEnabled: true,
      rewardsEligible: true,
    });
    expect(mine.availableCoupon?.id).toBe(minted[0].id);
  });

  it("never mints for business-owning users, business referrers, manual bookings, or disabled rewards", async () => {
    // Business-owning referrer (owner-aria): records still qualify, no coupon.
    writeJson("referrals", [
      record("r-owner-1", "user", "owner-aria", "invitee-o1"),
      record("r-owner-2", "user", "owner-aria", "invitee-o2"),
    ]);
    writeBookings([
      booking({ id: "bo1", customerId: "invitee-o1" }),
      booking({ id: "bo2", customerId: "invitee-o2" }),
    ]);
    await completeViaManagement("bo1");
    await completeViaManagement("bo2");
    expect(readReferralRecords().every((item) => item.status === "qualified")).toBe(true);
    expect(readReferralCoupons().filter((item) => item.userId === "owner-aria")).toEqual([]);

    writeJson("session", ownerAria);
    const ownerMine = await mockReferralService.getMine();
    expect(ownerMine.rewardsEligible).toBe(false);

    // Business referrer: count/report only.
    writeJson("referrals", [
      record("r-biz-1", "business", "aria-beauty", "invitee-b1"),
      record("r-biz-2", "business", "aria-beauty", "invitee-b2"),
    ]);
    writeJson("referralCoupons", []);
    writeBookings([
      booking({ id: "bb1", customerId: "invitee-b1" }),
      booking({ id: "bb2", customerId: "invitee-b2" }),
    ]);
    await completeViaManagement("bb1");
    await completeViaManagement("bb2");
    expect(readReferralRecords().every((item) => item.status === "qualified")).toBe(true);
    expect(readReferralCoupons()).toEqual([]);

    // Manual (phone/walk-in) bookings never qualify a referral.
    writeJson("referrals", [record("r-manual", "user", "customer-ali", "invitee-m1")]);
    writeBookings([booking({ id: "bm1", customerId: "invitee-m1", source: "manual" })]);
    await completeViaManagement("bm1");
    expect(readReferralRecords()[0].status).toBe("registered");

    // Disabled rewards: qualification is recorded, nothing is minted.
    writeJson("policy", { referralRewardsEnabled: false });
    writeJson("referrals", [
      record("r-off-1", "user", "customer-ali", "invitee-off1"),
      record("r-off-2", "user", "customer-ali", "invitee-off2"),
    ]);
    writeJson("referralCoupons", []);
    writeBookings([
      booking({ id: "bf1", customerId: "invitee-off1" }),
      booking({ id: "bf2", customerId: "invitee-off2" }),
    ]);
    await completeViaManagement("bf1");
    await completeViaManagement("bf2");
    expect(readReferralRecords().every((item) => item.status === "qualified")).toBe(true);
    expect(readReferralCoupons()).toEqual([]);
  });

  it("freezes minted terms against later policy changes", async () => {
    writeJson("referrals", [
      record("r-s1", "user", "customer-ali", "invitee-s1"),
      record("r-s2", "user", "customer-ali", "invitee-s2"),
    ]);
    writeBookings([
      booking({ id: "bs1", customerId: "invitee-s1" }),
      booking({ id: "bs2", customerId: "invitee-s2" }),
    ]);
    await completeViaManagement("bs1");
    await completeViaManagement("bs2");
    const minted = readReferralCoupons()[0];
    expect(minted.terms.discountPercent).toBe(20);

    writeJson("policy", { referralDiscountPercent: 50 });
    expect(readReferralCoupons()[0].terms.discountPercent).toBe(20);

    // And the frozen terms drive the discount at checkout.
    writeJson("session", ali);
    writeJson("now", "2025-12-10T09:41:00+03:30");
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T12:00:00+03:30",
      staffId: "staff-ali",
      referralCouponId: minted.id,
    });
    expect(created.referralDiscountAmount).toBe(20000);
    expect(created.referralSnapshot?.discountPercent).toBe(20);
  });
});

describe("coupon use at booking creation and payment (REF-2)", () => {
  it("attaches the coupon, charges the discounted deposit, and keeps full-deposit venue remainder", async () => {
    writeJson("referralCoupons", [coupon()]);
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T12:00:00+03:30",
      staffId: "staff-ali",
      referralCouponId: "coupon-test-1",
    });
    expect(created).toMatchObject({
      depositAmount: 100000,
      referralCouponId: "coupon-test-1",
      referralDiscountAmount: 20000,
      balanceDueAtBusiness: 800000,
    });
    expect(created.referralSnapshot).toEqual(TERMS);
    expect(readJson("payments", [])).toEqual([
      expect.objectContaining({ bookingId: created.id, amount: 80000, status: "pending" }),
    ]);
    expect(readReferralCoupons()[0]).toMatchObject({
      status: "used",
      usedBookingId: created.id,
      discountAmount: 20000,
    });

    const paid = await mockBookingService.pay(created.id);
    expect(paid.booking).toMatchObject({ status: "confirmed", paidTotal: 80000 });
    expect(readLedgerEntries().map((entry) => [entry.type, entry.amount])).toEqual([
      ["online_payment", 80000],
      ["commission", -10000],
      ["business_share", 90000],
      ["referral_subsidy", -20000],
    ]);
  });

  it("rejects coupons for zero-deposit bookings, other users, and reuse", async () => {
    writeJson("referralCoupons", [
      coupon(),
      coupon({ id: "coupon-other", userId: "admin-customer-065" }),
      coupon({ id: "coupon-used", status: "used", usedBookingId: "booking-earlier", discountAmount: 20000 }),
    ]);
    await expect(mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-nails"],
      startsAt: "2025-12-13T12:00:00+03:30",
      staffId: "staff-ali",
      referralCouponId: "coupon-test-1",
    })).rejects.toThrow("booking:coupon_unavailable");
    await expect(mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T12:00:00+03:30",
      staffId: "staff-ali",
      referralCouponId: "coupon-other",
    })).rejects.toThrow("booking:coupon_unavailable");
    await expect(mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T12:00:00+03:30",
      staffId: "staff-ali",
      referralCouponId: "coupon-used",
    })).rejects.toThrow("booking:coupon_unavailable");
    expect(readReferralCoupons().find((item) => item.id === "coupon-test-1")?.status).toBe("available");
    expect(readBookings()).toEqual([]);
  });

  it("restores the coupon when the discounted payment fails", async () => {
    writeJson("referralCoupons", [coupon()]);
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T12:00:00+03:30",
      staffId: "staff-ali",
      referralCouponId: "coupon-test-1",
    });
    writeJson("paymentOutcome", "failed");
    const failed = await mockBookingService.pay(created.id);
    expect(failed.payment.status).toBe("failed");
    expect(readReferralCoupons()[0]).toMatchObject({ status: "available" });
    expect(readReferralCoupons()[0].usedBookingId).toBeUndefined();
    expect(readLedgerEntries()).toEqual([]);
  });
});

describe("coupon refunds: restore only on full refund (D138)", () => {
  function seedPaidCouponBooking(patch: Partial<Booking> = {}): Booking {
    const fixture = couponBooking(patch);
    writeBookings([fixture]);
    writeJson("referralCoupons", [coupon({
      status: "used",
      usedBookingId: fixture.id,
      discountAmount: 20000,
    })]);
    appendLedgerEntries(paymentLedgerEntries(fixture, "2025-12-01T12:00:00+03:30"));
    return fixture;
  }

  it("restores the coupon after a free-window customer cancellation with fully reversed subsidy", async () => {
    const fixture = seedPaidCouponBooking();
    writeJson("session", ali);
    writeJson("now", "2025-12-13T09:00:00+03:30");
    const cancelled = await mockBookingService.cancel(fixture.id, "customer");
    expect(cancelled.refundedAmount).toBe(80000);
    expect(cancelled.ledger.map((entry) => [entry.type, entry.amount])).toEqual([
      ["refund", -80000],
      ["commission_reversal", 10000],
      ["business_share", -90000],
      ["referral_subsidy", 20000],
    ]);
    expect(readReferralCoupons()[0]).toMatchObject({ status: "available" });
    expect(readReferralCoupons()[0].usedBookingId).toBeUndefined();
    const summary = summarizeLedger(readLedgerEntries(), "2025-12-13T09:00:00+03:30", "all");
    expect(summary).toMatchObject({ commission: 0, referralSubsidy: 0, netCommission: 0, businessShare: 0 });
  });

  it("restores the coupon after a business cancellation", async () => {
    const fixture = seedPaidCouponBooking();
    writeJson("now", "2025-12-12T09:00:00+03:30");
    writeJson("session", ownerAria);
    const cancelled = await mockBusinessManagementService.updateBookingStatus("aria-beauty", fixture.id, "cancelled");
    expect(cancelled).toMatchObject({ status: "cancelled", refundedAmount: 80000 });
    expect(readReferralCoupons()[0].status).toBe("available");
    const summary = summarizeLedger(readLedgerEntries(), "2025-12-12T09:00:00+03:30", "all");
    expect(summary.referralSubsidy).toBe(0);
  });

  it("keeps the coupon used and shares only the retained amount after a late cancellation", async () => {
    const fixture = seedPaidCouponBooking();
    writeJson("session", ali);
    writeJson("now", "2025-12-12T09:00:00+03:30");
    const cancelled = await mockBookingService.cancel(fixture.id, "customer");
    // 25% of the amount actually paid (80000), not of the full 100000 deposit.
    expect(cancelled.refundedAmount).toBe(20000);
    expect(cancelled.ledger.map((entry) => [entry.type, entry.amount])).toEqual([
      ["refund", -20000],
      ["commission_reversal", 4000],
      ["business_share", -36000],
      ["referral_subsidy", 20000],
    ]);
    expect(readReferralCoupons()[0]).toMatchObject({ status: "used", usedBookingId: fixture.id });
    const summary = summarizeLedger(readLedgerEntries(), "2025-12-12T09:00:00+03:30", "all");
    // Retained 60000: commission 6000 on retained only, no subsidy remains.
    expect(summary).toMatchObject({
      commission: 6000,
      referralSubsidy: 0,
      netCommission: 6000,
      businessShare: 54000,
    });
  });

  it("keeps the coupon used after a no-show and reverses the subsidy", async () => {
    const fixture = seedPaidCouponBooking();
    writeJson("now", "2025-12-13T11:00:00+03:30");
    writeJson("session", ownerAria);
    const updated = await mockBusinessManagementService.updateBookingStatus("aria-beauty", fixture.id, "no_show");
    expect(updated).toMatchObject({ status: "no_show", refundedAmount: 20000 });
    expect(readReferralCoupons()[0]).toMatchObject({ status: "used", usedBookingId: fixture.id });
    const summary = summarizeLedger(readLedgerEntries(), "2025-12-13T11:00:00+03:30", "all");
    expect(summary).toMatchObject({ commission: 6000, referralSubsidy: 0, netCommission: 6000, businessShare: 54000 });
  });

  it("keeps the coupon used and the subsidy booked after completion", async () => {
    const fixture = seedPaidCouponBooking();
    await completeViaManagement(fixture.id);
    expect(readReferralCoupons()[0]).toMatchObject({ status: "used", usedBookingId: fixture.id });
    const summary = summarizeLedger(readLedgerEntries(), "2025-12-13T09:00:00+03:30", "all");
    expect(summary).toMatchObject({
      onlinePayments: 80000,
      commission: 10000,
      referralSubsidy: -20000,
      netCommission: -10000,
      businessShare: 90000,
    });
  });
});

describe("admin coupon projection (REF-2)", () => {
  it("lists coupons with status and the net subsidy cost from the ledger", async () => {
    const fixture = couponBooking({ id: "booking-admin-coupon" });
    writeBookings([fixture]);
    writeJson("referralCoupons", [coupon({ status: "used", usedBookingId: fixture.id, discountAmount: 20000 })]);
    appendLedgerEntries(paymentLedgerEntries(fixture, "2025-12-01T12:00:00+03:30"));

    writeJson("session", admin);
    const result = await mockReferralService.getAdminCoupons();
    expect(result.subsidyTotal).toBe(20000);
    expect(result.coupons).toEqual([
      expect.objectContaining({
        id: "coupon-test-1",
        userId: "customer-ali",
        userName: "علی مشتری",
        status: "used",
        discountPercent: 20,
        discountAmount: 20000,
      }),
    ]);
  });
});

describe("ledger rebuild for zero-refund coupon bookings", () => {
  function seedTerminal(patch: Partial<Booking>): Booking {
    const fixture = couponBooking({ refundedAmount: 0, ...patch });
    writeBookings([fixture]);
    remove("ledger"); // no stored ledger → readLedgerEntries rebuilds from bookings
    return fixture;
  }

  it("ensureLedgerForBookings backfills adjustments for a cancelled coupon booking with refund 0", () => {
    const fixture = seedTerminal({ status: "cancelled" });
    const entries = ensureLedgerForBookings([fixture]);
    const pairs = entries.map((entry) => [entry.type, entry.amount]);
    expect(pairs).toContainEqual(["online_payment", 80000]);
    expect(pairs).toContainEqual(["commission_reversal", 2000]);
    expect(pairs).toContainEqual(["business_share", -18000]);
    expect(pairs).toContainEqual(["referral_subsidy", 20000]);
    expect(entries.some((entry) => entry.type === "refund")).toBe(false);
    const summary = summarizeLedger(entries, "2025-12-13T09:00:00+03:30", "all");
    expect(summary).toMatchObject({
      commission: 8000,
      referralSubsidy: 0,
      netCommission: 8000,
      businessShare: 72000,
    });
  });

  it("readLedgerEntries rebuild (ledgerForBookings) does the same for a no-show coupon booking", () => {
    seedTerminal({ status: "no_show" });
    const entries = readLedgerEntries();
    const pairs = entries.map((entry) => [entry.type, entry.amount]);
    // Refund 0 on the paid 80000: commission recomputed on retained (8000),
    // so 2000 is reversed and the 20000 subsidy is fully clawed back.
    expect(pairs).toContainEqual(["commission_reversal", 2000]);
    expect(pairs).toContainEqual(["referral_subsidy", 20000]);
    expect(pairs).toContainEqual(["business_share", -18000]);
    expect(summarizeLedger(entries, "2025-12-13T11:00:00+03:30", "all")).toMatchObject({
      commission: 8000,
      referralSubsidy: 0,
      netCommission: 8000,
      businessShare: 72000,
    });
  });

  it("a non-coupon terminal booking with refund 0 gets payment entries only", () => {
    const fixture = booking({ status: "cancelled", refundedAmount: 0 });
    writeBookings([fixture]);
    remove("ledger"); // no stored ledger → readLedgerEntries rebuilds from bookings
    const entries = ensureLedgerForBookings([fixture]);
    expect(entries.map((entry) => entry.type)).toEqual(["online_payment", "commission", "business_share"]);
  });
});

describe("invite page coupon data (Part 1)", () => {
  it("getMine exposes the coupon cap and restoredAt after a full-refund restore", async () => {
    const fixture = couponBooking();
    writeBookings([fixture]);
    writeJson("referralCoupons", [coupon({ status: "used", usedBookingId: fixture.id, discountAmount: 20000 })]);
    appendLedgerEntries(paymentLedgerEntries(fixture, "2025-12-01T12:00:00+03:30"));

    writeJson("session", ali);
    writeJson("now", "2025-12-13T09:00:00+03:30");
    await mockBookingService.cancel(fixture.id, "customer");

    const mine = await mockReferralService.getMine();
    expect(mine.maxCouponsPerUser).toBe(1);
    expect(mine.coupons).toHaveLength(1);
    expect(mine.coupons[0]).toMatchObject({ status: "available" });
    expect(Date.parse(mine.coupons[0].restoredAt ?? "")).toBe(Date.parse("2025-12-13T09:00:00+03:30"));
  });
});
