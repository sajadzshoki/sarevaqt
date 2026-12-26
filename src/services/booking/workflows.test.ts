import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBookingService } from "./mock";
import { readBookings, writeBookings, writePayments } from "@/mocks/bookingStore";
import { ensureLedgerForBookings, readLedgerEntries } from "@/mocks/ledgerStore";
import { businessCacheRevision } from "@/lib/businessCache";
import { writeJson } from "@/mocks/store";
import type { Booking } from "@/types/models";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const customer = { role: "customer", userId: "customer-ali", cityId: "tehran", neighborhoodId: null };

function booking(): Booking {
  return {
    id: "booking-workflow",
    businessId: "aria-beauty",
    customerId: "customer-ali",
    customerName: "علی مشتری",
    serviceId: "svc-haircut",
    serviceIds: ["svc-haircut"],
    items: [],
    startsAt: "2025-12-13T10:00:00+03:30",
    endsAt: "2025-12-13T11:00:00+03:30",
    status: "checkout",
    source: "online",
    serviceName: "کوتاهی و براشینگ",
    businessName: "سالن زیبایی آریا",
    businessCoverUrl: "/cover.jpg",
    serviceSnapshot: { id: "svc-haircut", name: "کوتاهی و براشینگ", durationMinutes: 60, price: 900000 },
    servicePrice: 900000,
    totalDurationMinutes: 60,
    totalPrice: 900000,
    depositAmount: 100000,
    paidTotal: 0,
    balanceDueAtBusiness: 800000,
    createdAt: "2025-12-01T12:00:00+03:30",
    cancellationPolicy: { freeWindowHours: 6, depositRefundPercent: 25, noShowRefundPercent: 25 },
    commissionRate: 10,
  };
}

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("session", customer);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  writeJson("ledger", []);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("booking payment and cancellation workflows", () => {
  it("writes payment and refund ledger entries and keeps backfill idempotent", async () => {
    writeBookings([booking()]);
    writePayments([{ id: "payment-workflow", bookingId: booking().id, amount: 100000, kind: "deposit", status: "pending" }]);

    const paymentRevision = businessCacheRevision();
    const paid = await mockBookingService.pay(booking().id);
    expect(businessCacheRevision()).toBeGreaterThan(paymentRevision);
    expect(paid).toMatchObject({ payment: { status: "succeeded" }, booking: { status: "confirmed", paidTotal: 100000 } });
    expect(readLedgerEntries().map((entry) => [entry.type, entry.amount])).toEqual([
      ["online_payment", 100000],
      ["commission", -10000],
      ["business_share", 90000],
    ]);

    writeJson("now", "2025-12-12T09:00:00+03:30");
    const cancellationRevision = businessCacheRevision();
    const cancelled = await mockBookingService.cancel(booking().id, "customer");
    expect(businessCacheRevision()).toBeGreaterThan(cancellationRevision);
    expect(cancelled).toMatchObject({ refundedAmount: 25000, booking: { status: "cancelled", refundedAmount: 25000 } });
    expect(cancelled.ledger.map((entry) => [entry.type, entry.amount])).toEqual([
      ["refund", -25000],
      ["commission_reversal", 2500],
      ["business_share", -22500],
    ]);
    expect(readLedgerEntries()).toHaveLength(6);

    ensureLedgerForBookings(readBookings());
    ensureLedgerForBookings(readBookings());
    expect(readLedgerEntries()).toHaveLength(6);
  });

  it("blocks customer cancellation at start and keeps business cancellation refundable", async () => {
    writeBookings([{ ...booking(), status: "confirmed", paidTotal: 100000 }]);
    writeJson("now", "2025-12-13T10:00:00+03:30");
    await expect(mockBookingService.cancel(booking().id, "customer")).rejects.toThrow("booking:not_cancellable");
    writeJson("session", { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" });
    const cancelled = await mockBookingService.cancel(booking().id, "business");
    expect(cancelled).toMatchObject({ refundedAmount: 100000, booking: { status: "cancelled", cancelledBy: "business" } });
  });

  it("does not expose customer booking operations to management sessions", async () => {
    writeJson("session", { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" });
    await expect(mockBookingService.listMine()).resolves.toEqual([]);
    await expect(mockBookingService.pay(booking().id)).rejects.toThrow("booking:authentication_required");
    await expect(mockBookingService.create({
      businessId: "aria-beauty",
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
    })).rejects.toThrow("booking:authentication_required");
  });
});
