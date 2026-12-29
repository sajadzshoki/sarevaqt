import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockAdminService } from "../admin/mock";
import { mockBookingService } from "../booking/mock";
import { mockBusinessManagementService } from "../management/mock";
import { writeBookings } from "@/mocks/bookingStore";
import { readSettlementRequests } from "@/mocks/settlementStore";
import { remove, writeJson } from "@/mocks/store";
import { isValidCardNumber, isValidIban, maskDestination } from "@/lib/payoutAccount";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const admin = { role: "admin", userId: "admin-1", cityId: "tehran", adminAuthenticated: true };
const customer = { role: "customer", userId: "customer-ali", cityId: "tehran" };
const owner = { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" };

const VALID_CARD = "6037991234567893";
const VALID_IBAN = "IR040580000000123456789012";

/** One completed online booking leaves a settled business_share eligible (90000). */
async function seedEligibleBooking(): Promise<string> {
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
  writeJson("session", owner);
  return created.id;
}

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeBookings([]);
  remove("ledger");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("settlement payout requests (D143)", () => {
  it("validates card and IBAN destinations", () => {
    expect(isValidCardNumber(VALID_CARD)).toBe(true);
    expect(isValidCardNumber("6037991234567890")).toBe(false);
    expect(isValidCardNumber("603799")).toBe(false);
    expect(isValidIban(VALID_IBAN)).toBe(true);
    expect(isValidIban("IR050580000000123456789012")).toBe(false);
    expect(isValidIban("040580000000123456789012")).toBe(true);
    expect(maskDestination("card", VALID_CARD)).toBe("•••• •••• •••• 7893");
    expect(maskDestination("iban", VALID_IBAN).endsWith("9012")).toBe(true);
  });

  it("rejects requests without an eligible total or with a bad destination", async () => {
    writeJson("session", owner);
    await expect(mockBusinessManagementService.requestSettlement("aria-beauty", {
      method: "card",
      destination: VALID_CARD,
    })).rejects.toThrow("settlement:nothing_to_settle");

    await seedEligibleBooking();
    await expect(mockBusinessManagementService.requestSettlement("aria-beauty", {
      method: "card",
      destination: "6037991234567890",
    })).rejects.toThrow("settlement:invalid_destination");
    await expect(mockBusinessManagementService.requestSettlement("aria-beauty", {
      method: "iban",
      destination: "IR050580000000123456789012",
    })).rejects.toThrow("settlement:invalid_destination");
    expect(readSettlementRequests()).toEqual([]);
  });

  it("records one pending request with the eligible snapshot and blocks duplicates", async () => {
    await seedEligibleBooking();
    const request = await mockBusinessManagementService.requestSettlement("aria-beauty", {
      method: "card",
      destination: "6037 9912 3456 7893",
    });
    expect(request).toMatchObject({
      businessId: "aria-beauty",
      method: "card",
      destination: VALID_CARD,
      amount: 90000,
      status: "pending",
    });
    await expect(mockBusinessManagementService.requestSettlement("aria-beauty", {
      method: "iban",
      destination: VALID_IBAN,
    })).rejects.toThrow("settlement:request_pending");

    const data = await mockBusinessManagementService.getSettlements("aria-beauty");
    expect(data.pendingRequest).toMatchObject({ id: request.id, destination: VALID_CARD });
  });

  it("accepts an IBAN destination and fulfills the request when the admin records payment", async () => {
    const bookingId = await seedEligibleBooking();
    const request = await mockBusinessManagementService.requestSettlement("aria-beauty", {
      method: "iban",
      destination: "IR04 0580 0000 0012 3456 7890 12",
    });
    expect(request.destination).toBe(VALID_IBAN);

    writeJson("session", admin);
    const recorded = await mockAdminService.recordSettlement({
      businessId: "aria-beauty",
      bookingIds: [bookingId],
      settlementDate: "2025-12-10",
      bankReference: "bank-test-1",
    });
    const business = recorded.businesses.find((item) => item.businessId === "aria-beauty");
    expect(business?.pendingRequest).toBeNull();
    const stored = readSettlementRequests().find((item) => item.id === request.id);
    expect(stored).toMatchObject({ status: "fulfilled", settlementId: business?.history[0]?.settlement.id });

    // Reversing the payment reopens the request for a corrected payout.
    await mockAdminService.reverseSettlement({
      settlementId: business!.history[0]!.settlement.id,
      reason: "اشتباه در حساب مقصد",
    });
    expect(readSettlementRequests().find((item) => item.id === request.id)).toMatchObject({ status: "pending" });
  });
});
