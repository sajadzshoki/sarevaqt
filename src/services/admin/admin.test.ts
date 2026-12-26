import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockAuthService } from "@/services/auth/mock";
import { mockBookingService } from "@/services/booking/mock";
import { mockBusinessManagementService } from "@/services/management/mock";
import { mockDiscoveryService } from "@/services/discovery/mock";
import { mockHomeService } from "@/services/home/mock";
import { mockAdminService } from "./mock";
import { readBookings, writeBookings } from "@/mocks/bookingStore";
import { writeJson } from "@/mocks/store";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const adminPhone = "09120000004";
const admin = { role: "admin", userId: "admin-1", cityId: "tehran", adminAuthenticated: true };
const customer = { role: "customer", userId: "customer-ali", cityId: "tehran" };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeBookings([]);
  writeJson("ledger", []);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin authentication", () => {
  it("requires a valid OTP and password together", async () => {
    const request = await mockAuthService.requestOtp(adminPhone);
    await expect(async () => mockAuthService.loginAdmin({
      requestId: request.requestId,
      phone: adminPhone,
      code: request.demoCode ?? "",
      password: "wrong",
    })).rejects.toThrow("auth: invalid_credentials");

    const result = await mockAuthService.loginAdmin({
      requestId: request.requestId,
      phone: adminPhone,
      code: request.demoCode ?? "",
      password: "admin-test",
    });
    expect(result.session).toMatchObject({ role: "admin", adminAuthenticated: true });

    const ordinaryRequest = await mockAuthService.requestOtp(adminPhone);
    const ordinary = await mockAuthService.verifyOtp(ordinaryRequest.requestId, ordinaryRequest.demoCode ?? "");
    expect(ordinary.session.adminAuthenticated).not.toBe(true);
    const passwordOnly = await mockAuthService.loginWithPassword(adminPhone, "admin-test");
    expect(passwordOnly.session.adminAuthenticated).not.toBe(true);
  });

  it("rejects admin data reads without the dedicated admin session", async () => {
    writeJson("session", { role: "admin", userId: "admin-1", cityId: "tehran" });
    expect(() => mockAdminService.getBusinesses()).toThrow("admin:forbidden");
    await expect(mockBusinessManagementService.getBusiness("aria-beauty")).rejects.toThrow("business:forbidden");
    writeJson("session", admin);
    expect(mockAdminService.getBusinesses()).toBeInstanceOf(Array);
    await expect(mockBusinessManagementService.getBusiness("aria-beauty")).resolves.toMatchObject({ id: "aria-beauty" });
  });
});

describe("admin management writes", () => {
  it("persists business, user, location and category edits", async () => {
    writeJson("session", admin);
    const business = await mockAdminService.updateBusiness("aria-beauty", {
      name: "سالن آزمایشی",
      commissionRateOverride: 12,
    });
    expect(business).toMatchObject({ name: "سالن آزمایشی", commissionRateOverride: 12 });
    const discovery = mockDiscoveryService.search({ cityId: "tehran" });
    expect(discovery.businesses.find((item) => item.id === "aria-beauty")?.name).toBe("سالن آزمایشی");
    const home = await mockHomeService.getHome("tehran");
    expect(home.nearbyBusinesses.find((item) => item.id === "aria-beauty")?.name).toBe("سالن آزمایشی");

    const user = await mockAdminService.updateUser("customer-ali", {
      name: "مشتری ویرایش‌شده",
      cityId: "shiraz",
      active: false,
    });
    expect(user).toMatchObject({ name: "مشتری ویرایش‌شده", cityId: "shiraz", active: false });

    const withProvince = await mockAdminService.saveLocation({ kind: "province", name: "استان آزمایشی" });
    const province = withProvince.provinces.find((item) => item.name === "استان آزمایشی");
    expect(province).toBeDefined();
    const withCity = await mockAdminService.saveLocation({
      kind: "city",
      name: "شهر آزمایشی",
      provinceId: province?.id,
    });
    expect(withCity.cities.some((item) => item.name === "شهر آزمایشی" && item.provinceId === province?.id)).toBe(true);

    const categories = await mockAdminService.saveCategory({ name: "دسته آزمایشی", icon: "grid" });
    expect(categories.some((item) => item.name === "دسته آزمایشی" && item.active !== false)).toBe(true);
  });

  it("edits complete business, user and existing booking fields without changing snapshots", async () => {
    writeJson("session", admin);
    const business = await mockAdminService.updateBusiness("aria-beauty", {
      address: "تهران، آدرس جدید",
      phone: "02188776655",
      about: "توضیح جدید",
      provinceId: "province-tehran",
      cityId: "tehran",
      neighborhoodId: "tehran-north",
      mapPin: "پین جدید",
      lat: 35.71,
      lng: 51.41,
    });
    expect(business).toMatchObject({ neighborhoodId: "tehran-north", mapPin: "پین جدید", about: "توضیح جدید" });
    const user = await mockAdminService.updateUser("customer-ali", {
      phone: "09121112222",
      businessId: "aria-beauty",
    });
    expect(user).toMatchObject({ phone: "09121112222", businessId: "aria-beauty" });
    expect(() => mockAdminService.updateUser("customer-ali", { phone: adminPhone })).toThrow("admin:phone_exists");

    writeJson("session", customer);
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-nails"],
      startsAt: "2025-12-13T10:00:00+03:30",
    });
    const originalSnapshot = created.serviceSnapshot;
    writeJson("session", admin);
    const updated = await mockAdminService.updateBooking("aria-beauty", created.id, {
      startsAt: "2025-12-13T12:00:00+03:30",
      customerName: "مشتری ویرایش‌شده",
      customerPhone: "09121113333",
    });
    expect(updated).toMatchObject({ customerName: "مشتری ویرایش‌شده", customerPhone: "09121113333" });
    expect(updated.serviceSnapshot).toEqual(originalSnapshot);
    expect(updated.depositAmount).toBe(created.depositAmount);
  });

  it("applies admin booking transitions to persisted bookings", async () => {
    writeJson("session", customer);
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    });
    await mockBookingService.pay(created.id);
    writeJson("session", admin);
    const inProgress = await mockAdminService.updateBookingStatus("aria-beauty", created.id, "in_progress");
    expect(inProgress.status).toBe("in_progress");
    const completed = await mockAdminService.updateBookingStatus("aria-beauty", created.id, "completed");
    expect(completed.status).toBe("completed");
    expect(readBookings().find((item) => item.id === created.id)?.status).toBe("completed");
  });
  it("uses the original booking snapshot for a combined schedule and no-show edit", async () => {
    writeJson("session", admin);
    await mockAdminService.updatePolicy({ noShowRefundPercent: 25 });
    writeJson("session", customer);
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    });
    await mockBookingService.pay(created.id);
    writeJson("now", "2025-12-14T12:00:00+03:30");
    writeJson("session", admin);

    const updated = await mockAdminService.updateBooking("aria-beauty", created.id, {
      startsAt: "2025-12-20T10:00:00+03:30",
      status: "no_show",
    });
    expect(updated).toMatchObject({
      status: "no_show",
      startsAt: "2025-12-20T10:00:00+03:30",
      refundedAmount: 25000,
      depositAmount: created.depositAmount,
      commissionRate: created.commissionRate,
      cancellationPolicy: created.cancellationPolicy,
    });
    expect(updated.serviceSnapshot).toEqual(created.serviceSnapshot);
  });

  it("records eligible settlements once and exposes append-only history to owners only", async () => {
    writeJson("session", customer);
    const created = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    });
    await mockBookingService.pay(created.id);
    writeJson("session", admin);
    await mockAdminService.updateBookingStatus("aria-beauty", created.id, "in_progress");
    await mockAdminService.updateBookingStatus("aria-beauty", created.id, "completed");
    const input = {
      businessId: "aria-beauty",
      bookingIds: [created.id],
      settlementDate: "2025-12-10",
      bankReference: "bank-test-1",
      note: "پرداخت خارج از اپ",
    };
    const recorded = await mockAdminService.recordSettlement(input);
    const business = recorded.businesses.find((item) => item.businessId === "aria-beauty");
    expect(business?.history[0]).toMatchObject({
      settlement: { amount: 90000, bankReference: "bank-test-1" },
      status: "settled",
    });
    expect(business?.eligibleRows).toEqual([]);
    await expect(mockAdminService.recordSettlement(input)).rejects.toThrow("admin:no_eligible_settlement");
    const reversed = await mockAdminService.reverseSettlement({ settlementId: business!.history[0]!.settlement.id, reason: "اشتباه در مرجع بانکی" });
    expect(reversed.businesses.find((item) => item.businessId === "aria-beauty")?.history[0]?.status).toBe("reversed");
    writeJson("session", { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" });
    const ownerHistory = await mockBusinessManagementService.getSettlements("aria-beauty");
    expect(ownerHistory.history[0]?.status).toBe("reversed");
    writeJson("session", { role: "staff", userId: "staff-aria", cityId: "tehran", businessId: "aria-beauty" });
    await expect(mockBusinessManagementService.getSettlements("aria-beauty")).rejects.toThrow("business:forbidden");
  });
});

describe("admin policy snapshots", () => {
  it("applies new defaults only to new bookings and preserves existing snapshots", async () => {
    writeJson("session", admin);
    await mockAdminService.updatePolicy({ commissionRateDefault: 20, cancellationFreeHours: 2 });
    writeJson("session", customer);
    const input = {
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
    };
    const first = await mockBookingService.create({ ...input, startsAt: "2025-12-13T10:00:00+03:30" });
    expect(first).toMatchObject({ commissionRate: 20, cancellationPolicy: { freeWindowHours: 2 } });

    writeJson("session", admin);
    await mockAdminService.updatePolicy({ commissionRateDefault: 30, cancellationFreeHours: 4 });
    expect(readBookings()[0]).toMatchObject({ commissionRate: 20, cancellationPolicy: { freeWindowHours: 2 } });

    writeJson("session", customer);
    const second = await mockBookingService.create({ ...input, startsAt: "2025-12-13T11:00:00+03:30" });
    expect(second).toMatchObject({ commissionRate: 30, cancellationPolicy: { freeWindowHours: 4 } });
    expect(readBookings()[0]).toMatchObject({ commissionRate: 20, cancellationPolicy: { freeWindowHours: 2 } });
  });

  it("keeps an explicit business override when the platform default changes", async () => {
    writeJson("session", admin);
    await mockAdminService.updateBusiness("aria-beauty", { commissionRateOverride: 15 });
    await mockAdminService.updatePolicy({ commissionRateDefault: 35 });
    writeJson("session", customer);
    const booking = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    });
    expect(booking.commissionRate).toBe(15);
  });

  it("applies per-business cancellation policies only to new bookings and supports inheritance", async () => {
    writeJson("session", admin);
    await mockAdminService.updatePolicy({
      cancellationFreeHours: 6,
      depositRefundPercent: 10,
      noShowRefundPercent: 20,
    });
    await mockAdminService.updateBusiness("aria-beauty", {
      cancellationPolicy: { freeWindowHours: 2, depositRefundPercent: 30, noShowRefundPercent: 40 },
    });
    writeJson("session", customer);
    const first = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    });
    expect(first.cancellationPolicy).toEqual({ freeWindowHours: 2, depositRefundPercent: 30, noShowRefundPercent: 40 });

    writeJson("session", admin);
    await mockAdminService.updatePolicy({
      cancellationFreeHours: 8,
      depositRefundPercent: 15,
      noShowRefundPercent: 25,
    });
    await mockAdminService.updateBusiness("aria-beauty", {
      cancellationPolicy: { freeWindowHours: 3, depositRefundPercent: 35, noShowRefundPercent: 45 },
    });
    expect(readBookings()[0].cancellationPolicy).toEqual({ freeWindowHours: 2, depositRefundPercent: 30, noShowRefundPercent: 40 });

    writeJson("session", customer);
    const second = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T11:00:00+03:30",
    });
    expect(second.cancellationPolicy).toEqual({ freeWindowHours: 3, depositRefundPercent: 35, noShowRefundPercent: 45 });

    writeJson("session", admin);
    await mockAdminService.updateBusiness("aria-beauty", { cancellationPolicy: null });
    await mockAdminService.updatePolicy({
      cancellationFreeHours: 9,
      depositRefundPercent: 50,
      noShowRefundPercent: 60,
    });
    writeJson("session", customer);
    const third = await mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-20T10:00:00+03:30",
    });
    expect(third.cancellationPolicy).toEqual({ freeWindowHours: 9, depositRefundPercent: 50, noShowRefundPercent: 60 });
    expect(readBookings()[0].cancellationPolicy).toEqual({ freeWindowHours: 2, depositRefundPercent: 30, noShowRefundPercent: 40 });
  });
});
