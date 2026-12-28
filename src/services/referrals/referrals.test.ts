import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockReferralService } from "./mock";
import { mockAuthService } from "@/services/auth/mock";
import { listMockAccounts, findMockAccountByPhone } from "@/mocks/authAccounts";
import { listBusinessDetails } from "@/mocks/businessDirectory";
import { readJson, writeJson } from "@/mocks/store";
import {
  applyReferralCodeForUser,
  readReferralRecords,
  referralCodeDirectory,
  referralCodeForOwner,
} from "@/mocks/referralStore";
import { isValidReferralCodeFormat } from "@/lib/referral";
import type { Booking, ReferralRecord, Session } from "@/types/models";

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
  neighborhoodId: null, phone: "09120000004", adminAuthenticated: true,
};

/** A well-formed code that belongs to nobody in the directory. */
function unknownCode(): string {
  const taken = new Set(referralCodeDirectory().keys());
  for (const candidate of ["ZZ999", "QQ888", "WW777", "XX666", "YY555"]) {
    if (!taken.has(candidate)) return candidate;
  }
  throw new Error("fixture exhausted");
}

function bookingFor(customerId: string): Booking {
  return {
    id: "booking-referral-fixture",
    businessId: "aria-beauty",
    customerId,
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
  } as Booking;
}

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("session", ali);
});

afterEach(() => vi.unstubAllGlobals());

describe("referral codes (REF-1)", () => {
  it("uses only the unambiguous alphabet and is stable across reads", () => {
    const accounts = listMockAccounts();
    const aliAccount = accounts.find((account) => account.id === "customer-ali");
    expect(aliAccount?.referralCode).toMatch(/^[A-HJKLMNP-Z2-9]{5}$/);
    expect(isValidReferralCodeFormat(aliAccount?.referralCode ?? "")).toBe(true);
    // Backfill is deterministic: a fresh listing returns the same codes.
    const again = listMockAccounts().find((account) => account.id === "customer-ali");
    expect(again?.referralCode).toBe(aliAccount?.referralCode);
  });

  it("keeps every user and business code unique in the shared namespace", () => {
    const directory = referralCodeDirectory();
    const accounts = listMockAccounts();
    const businesses = listBusinessDetails();
    expect(directory.size).toBe(accounts.length + businesses.length);
    for (const account of accounts) {
      expect(directory.get(account.referralCode ?? "")?.id).toBe(account.id);
    }
    for (const business of businesses) {
      expect(referralCodeForOwner("business", business.id)).toMatch(/^[A-HJKLMNP-Z2-9]{5}$/);
    }
  });

  it("assigns a code at signup and never changes it", async () => {
    const phone = "09129990001";
    const created = await mockAuthService.completeOnboarding(phone, "customer");
    const code = created.session.referralCode ?? "";
    expect(code).toMatch(/^[A-HJKLMNP-Z2-9]{5}$/);
    expect(findMockAccountByPhone(phone)?.referralCode).toBe(code);
    const again = await mockAuthService.completeOnboarding(phone, "customer");
    expect(again.session.referralCode).toBe(code);
  });
});

describe("entering a referral code (REF-1)", () => {
  beforeEach(() => {
    writeJson("referrals", []);
    writeJson("bookings", []);
  });

  it("accepts a user code and a business code, recording the right referrer kind", () => {
    const byUser = applyReferralCodeForUser("user-new-1", referralCodeForOwner("user", "customer-ali"));
    expect(byUser.ok).toBe(true);
    expect(byUser.ok && byUser.record).toMatchObject({
      referrerKind: "user", referrerId: "customer-ali", inviteeUserId: "user-new-1", status: "registered",
    });

    const byBusiness = applyReferralCodeForUser("user-new-2", referralCodeForOwner("business", "aria-beauty"));
    expect(byBusiness.ok).toBe(true);
    expect(byBusiness.ok && byBusiness.record.referrerKind).toBe("business");
    expect(readReferralRecords()).toHaveLength(2);
  });

  it("rejects malformed and unknown codes without creating a record", () => {
    expect(applyReferralCodeForUser("user-new-1", "AB1")).toEqual({ ok: false, reason: "invalid_code" });
    expect(applyReferralCodeForUser("user-new-1", "OI101")).toEqual({ ok: false, reason: "invalid_code" });
    expect(applyReferralCodeForUser("user-new-1", unknownCode())).toEqual({ ok: false, reason: "invalid_code" });
    expect(readReferralRecords()).toEqual([]);
  });

  it("rejects self-referral by user code and by own-business code", () => {
    expect(applyReferralCodeForUser("customer-ali", referralCodeForOwner("user", "customer-ali")))
      .toEqual({ ok: false, reason: "self_referral" });
    expect(applyReferralCodeForUser("owner-aria", referralCodeForOwner("business", "aria-beauty")))
      .toEqual({ ok: false, reason: "self_referral" });
    expect(readReferralRecords()).toEqual([]);
  });

  it("allows entering a code only once", () => {
    const invitee = "user-new-1";
    expect(applyReferralCodeForUser(invitee, referralCodeForOwner("user", "customer-ali")).ok).toBe(true);
    expect(applyReferralCodeForUser(invitee, referralCodeForOwner("business", "aria-beauty")))
      .toEqual({ ok: false, reason: "already_referred" });
    expect(readReferralRecords().filter((record) => record.inviteeUserId === invitee)).toHaveLength(1);
  });

  it("refuses entry after the first booking", () => {
    writeJson("bookings", [bookingFor("user-new-1")]);
    expect(applyReferralCodeForUser("user-new-1", referralCodeForOwner("user", "customer-ali")))
      .toEqual({ ok: false, reason: "too_late" });
    expect(readReferralRecords()).toEqual([]);
  });

  it("applies a login-flow code at signup, and a bad code never blocks account creation", async () => {
    const aliCode = referralCodeForOwner("user", "customer-ali");
    const created = await mockAuthService.completeOnboarding("09129990002", "customer", undefined, aliCode);
    expect(created.session.userId).toBeTruthy();
    const records = readReferralRecords();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ referrerId: "customer-ali", inviteeUserId: created.session.userId });

    const blocked = await mockAuthService.completeOnboarding("09129990003", "customer", undefined, unknownCode());
    expect(blocked.session.userId).toBeTruthy();
    expect(readReferralRecords()).toHaveLength(1);
  });
});

describe("referral service projections (REF-1)", () => {
  it("previews codes without throwing for bad ones", async () => {
    const valid = await mockReferralService.previewCode(referralCodeForOwner("user", "customer-ali"));
    expect(valid).toMatchObject({ valid: true, referrerKind: "user", referrerName: "علی مشتری" });
    expect(await mockReferralService.previewCode("nope")).toEqual({ valid: false });
    expect(await mockReferralService.previewCode(unknownCode())).toEqual({ valid: false });
  });

  it("getMine exposes names and statuses but never phone numbers", async () => {
    const mine = await mockReferralService.getMine();
    expect(mine.code).toBe(referralCodeForOwner("user", "customer-ali"));
    expect(mine.referralCount).toBe(2);
    expect(mine.qualifiedCount).toBe(1);
    expect(mine.invited.every((person) => person.name.length > 0)).toBe(true);
    expect(JSON.stringify(mine)).not.toContain("0912");
    // Ali already has seeded bookings, so entering a code is closed for him.
    expect(mine.canEnterCode).toBe(false);
  });

  it("getMine allows code entry for a fresh account with no bookings", async () => {
    writeJson("referrals", []);
    writeJson("bookings", []);
    const mine = await mockReferralService.getMine();
    expect(mine.canEnterCode).toBe(true);
    expect(mine.referrer).toBeNull();
    expect(mine.invited).toEqual([]);
  });

  it("applyCode requires a signed-in user", () => {
    writeJson("session", { role: "guest", userId: null, cityId: "tehran", neighborhoodId: null });
    expect(() => mockReferralService.applyCode(referralCodeForOwner("user", "customer-ali")))
      .toThrow("auth:login_required");
  });

  it("getForBusiness reports the business code and brought-customer counts to its owner only", async () => {
    writeJson("session", ownerAria);
    const info = await mockReferralService.getForBusiness("aria-beauty");
    expect(info.code).toBe(referralCodeForOwner("business", "aria-beauty"));
    expect(info).toMatchObject({ referralCount: 2, qualifiedCount: 1 });

    writeJson("session", ali);
    expect(() => mockReferralService.getForBusiness("aria-beauty")).toThrow("business:forbidden");
  });

  it("admin list and counts aggregate per referrer and respect filters", async () => {
    writeJson("session", admin);
    const all = await mockReferralService.listAdmin();
    expect(all).toHaveLength(4);
    expect(all.every((record) => record.referrerName && record.inviteeName)).toBe(true);

    const qualified = await mockReferralService.listAdmin({ status: "qualified" });
    expect(qualified).toHaveLength(2);
    const byBusiness = await mockReferralService.listAdmin({ referrerKind: "business" });
    expect(byBusiness).toHaveLength(2);

    const counts = await mockReferralService.listAdminCounts();
    expect(counts).toContainEqual(expect.objectContaining({
      kind: "user", id: "customer-ali", total: 2, qualified: 1,
    }));
    expect(counts).toContainEqual(expect.objectContaining({
      kind: "business", id: "aria-beauty", total: 2, qualified: 1,
    }));

    writeJson("session", ali);
    expect(() => mockReferralService.listAdmin()).toThrow("admin:forbidden");
  });

  it("seed records stay consistent with the stored shape", () => {
    const records: ReferralRecord[] = readJson("referrals", []) as ReferralRecord[];
    void records;
    expect(readReferralRecords().every((record) => isValidReferralCodeFormat(record.code))).toBe(true);
  });
});
