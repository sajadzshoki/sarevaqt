import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockPackageService } from "./mock";
import { mockBookingService } from "@/services/booking/mock";
import { mockBusinessManagementService } from "@/services/management/mock";
import { readBusinessPackages, writeBusinessPackages, writePackages } from "@/mocks/packageStore";
import { readLedgerEntries, writeLedgerEntries } from "@/mocks/ledgerStore";
import { writeBookings } from "@/mocks/bookingStore";
import { writeJson } from "@/mocks/store";
import { summarizeLedger } from "@/lib/ledger";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const admin = { role: "admin", userId: "admin-1", cityId: "tehran", adminAuthenticated: true };
const owner = { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" };
const customer = { role: "customer", userId: "customer-ali", cityId: "tehran" };

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeJson("session", admin);
  writePackages([]);
  writeBusinessPackages([]);
  writeLedgerEntries([]);
  writeBookings([]);
});

afterEach(() => vi.unstubAllGlobals());

describe("package sales and entitlements", () => {
  it("records one assignment and one ledger entry across repeated assignment clicks", async () => {
    await mockPackageService.save({
      name: "پکیج آزمایشی",
      price: 500000,
      durationDays: 30,
      limits: { maxServices: 2 },
      featureFlags: ["pro", "pro"],
    });
    const definition = (await mockPackageService.list())[0]!;
    const input = { businessId: "aria-beauty", packageId: definition.id, idempotencyKey: "sale-retry-1" };
    const first = await mockPackageService.assign(input);
    const retry = await mockPackageService.assign(input);
    const legacyRetry = await mockPackageService.assign({ businessId: input.businessId, packageId: input.packageId });
    expect(retry.id).toBe(first.id);
    expect(legacyRetry.id).toBe(first.id);
    expect(readBusinessPackages()).toHaveLength(1);
    expect(readLedgerEntries().filter((entry) => entry.type === "package_sale")).toHaveLength(1);
    expect(readLedgerEntries()[0]).toMatchObject({ packageId: definition.id, amount: -500000, status: "settled" });
    expect(summarizeLedger(readLedgerEntries(), "2025-12-10T09:41:00+03:30", "all").packageSales).toBe(500000);

    writeJson("session", owner);
    expect(await mockPackageService.getEntitlements("aria-beauty")).toMatchObject({
      businessId: "aria-beauty",
      features: ["pro"],
      limits: { maxServices: 2 },
      assignments: [{ id: first.id, status: "active" }],
    });
  });

  it("expires assignments using scenario time and rejects booking writes over maxServices", async () => {
    await mockPackageService.save({
      name: "یک خدمت",
      price: 100000,
      durationDays: 1,
      limits: { maxServices: 1 },
      featureFlags: [],
    });
    const definition = (await mockPackageService.list())[0]!;
    await mockPackageService.assign({ businessId: "aria-beauty", packageId: definition.id });
    writeJson("session", customer);
    const input = {
      businessId: "aria-beauty",
      serviceIds: ["svc-nails", "svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    };
    await expect(mockBookingService.create(input)).rejects.toThrow("booking:entitlement_limit");
    await expect(mockBookingService.getAvailability({ businessId: input.businessId, serviceIds: input.serviceIds })).resolves.toMatchObject({ slots: [] });

    writeJson("session", owner);
    await expect(mockBusinessManagementService.createManualBooking("aria-beauty", {
      customerName: "مشتری",
      serviceIds: input.serviceIds,
      startsAt: input.startsAt,
    })).rejects.toThrow("booking:entitlement_limit");

    writeJson("now", "2025-12-12T09:41:00+03:30");
    expect(await mockPackageService.getEntitlements("aria-beauty")).toMatchObject({ features: [], assignments: [] });
  });

  it("requires admin authorization for package management and member authorization for status", async () => {
    writeJson("session", customer);
    expect(() => mockPackageService.list()).toThrow("admin:forbidden");
    expect(() => mockPackageService.getEntitlements("aria-beauty")).toThrow("package:forbidden");
  });
});
