import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockBusinessManagementService } from "./mock";
import { mockBookingService } from "../booking/mock";
import { mockAuthService } from "../auth/mock";
import { readBookings, readPayments, writeBookings } from "@/mocks/bookingStore";
import { readBusinessCustomers } from "@/mocks/reviewStore";
import { ensureLedgerForBookings, readLedgerEntries } from "@/mocks/ledgerStore";
import { summarizeLedger } from "@/lib/ledger";
import { eligibleSettlementRows } from "@/lib/settlement";
import { appendSmsMessage, readSmsMessages } from "@/mocks/smsStore";
import { listMockAccounts } from "@/mocks/authAccounts";
import {
  applyReferralCodeForUser,
  readReferralRecords,
  referralCodeForOwner,
} from "@/mocks/referralStore";
import { remove, writeJson } from "@/mocks/store";

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, String(value)); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => { values.clear(); },
};

const owner = { role: "business", userId: "owner-aria", cityId: "tehran", businessId: "aria-beauty" };
const staff = { role: "staff", userId: "staff-aria", cityId: "tehran", businessId: "aria-beauty" };
const GUEST_PHONE = "09127778899";

beforeEach(() => {
  values.clear();
  vi.stubGlobal("localStorage", storage);
  writeJson("now", "2025-12-10T09:41:00+03:30");
  remove("ledger");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function manualInput(patch: Record<string, unknown> = {}) {
  return {
    customerName: "مشتری تلفنی",
    customerPhone: GUEST_PHONE,
    serviceIds: ["svc-nails"],
    startsAt: "2025-12-13T10:00:00+03:30",
    staffId: "staff-ali",
    ...patch,
  };
}

describe("manual booking (D141)", () => {
  it("starts confirmed with no deposit, payment or commission", async () => {
    writeJson("session", owner);
    writeBookings([]);
    // svc-haircut carries a deposit online; manually it must never block checkout.
    const created = await mockBusinessManagementService.createManualBooking("aria-beauty", {
      customerName: "مشتری تلفنی",
      customerPhone: GUEST_PHONE,
      serviceIds: ["svc-haircut"],
      startsAt: "2025-12-13T10:00:00+03:30",
      staffId: "staff-ali",
    });
    expect(created).toMatchObject({
      source: "manual",
      status: "confirmed",
      depositAmount: 0,
      paidTotal: 0,
      commissionRate: 0,
      paymentExpiresAt: undefined,
    });
    expect(created.balanceDueAtBusiness).toBe(created.totalPrice);
    expect(created.items.every((item) => item.depositAmount === 0 && item.balanceDueAtBusiness === item.servicePrice)).toBe(true);
    expect(readPayments().some((payment) => payment.bookingId === created.id)).toBe(false);
    // D146: the price is recorded for statistics only — exactly one
    // manual_booking entry, never commission/share, never settleable.
    const entries = readLedgerEntries().filter((entry) => entry.bookingId === created.id);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ type: "manual_booking", amount: created.totalPrice, status: "settled" });
    expect(ensureLedgerForBookings([created]).filter((entry) => entry.bookingId === created.id)).toHaveLength(1);
    const summary = summarizeLedger(readLedgerEntries(), "2025-12-13T12:00:00+03:30", "all");
    expect(summary.manualBookings).toBe(created.totalPrice);
    expect(summary.businessShare).toBe(0);
    expect(summary.onlinePayments).toBe(0);
    expect(eligibleSettlementRows(readLedgerEntries(), readBookings(), [], []).some((row) => row.bookingId === created.id)).toBe(false);
  });

  it("reverses the statistics entry when a manual booking is cancelled (D146)", async () => {
    writeJson("session", owner);
    writeBookings([]);
    const created = await mockBusinessManagementService.createManualBooking("aria-beauty", manualInput());
    await mockBookingService.cancel(created.id, "business");
    const entries = readLedgerEntries().filter((entry) => entry.bookingId === created.id && entry.type === "manual_booking");
    expect(entries).toHaveLength(2);
    expect(entries.map((entry) => entry.amount)).toEqual([created.totalPrice, -created.totalPrice]);
    const summary = summarizeLedger(readLedgerEntries(), "2025-12-13T12:00:00+03:30", "all");
    expect(summary.manualBookings).toBe(0);
    expect(summary.businessShare).toBe(0);
  });

  it("blocks the slot for online customers and rejects a second manual booking", async () => {
    writeJson("session", owner);
    writeBookings([]);
    const input = manualInput();
    await mockBusinessManagementService.createManualBooking("aria-beauty", input);

    const availability = await mockBookingService.getAvailability({
      businessId: "aria-beauty",
      serviceIds: ["svc-nails"],
      staffId: "staff-ali",
      date: "2025-12-13",
    });
    const target = Date.parse(input.startsAt);
    expect(availability.slots.some((slot) => Date.parse(slot.startsAt) === target)).toBe(false);
    expect(availability.takenSlots.some((slot) => Date.parse(slot.startsAt) === target)).toBe(true);

    await expect(mockBusinessManagementService.createManualBooking("aria-beauty", {
      ...input,
      customerName: "مشتری دوم",
    })).rejects.toThrow("booking:slot_unavailable");
  });

  it("sends the invite SMS once per phone per business, rate-limited across businesses", async () => {
    writeJson("session", owner);
    writeBookings([]);
    await mockBusinessManagementService.createManualBooking("aria-beauty", {
      ...manualInput(),
    });
    const first = readSmsMessages();
    expect(first).toHaveLength(1);
    expect(first[0]).toMatchObject({ kind: "manual_booking_invite", phone: GUEST_PHONE, businessId: "aria-beauty" });
    expect(first[0].body).toContain("سالن زیبایی آریا");
    expect(first[0].body).toContain("ref=");

    // Same phone, later slot, same business: never a second invite.
    await mockBusinessManagementService.createManualBooking("aria-beauty", manualInput({
      startsAt: "2025-12-13T14:00:00+03:30",
    }));
    expect(readSmsMessages()).toHaveLength(1);

    // A recent invite from another business rate-limits this phone everywhere.
    const otherPhone = "09128889900";
    appendSmsMessage({
      id: "sms-seed",
      kind: "manual_booking_invite",
      phone: otherPhone,
      businessId: "other-business",
      body: "seed",
      createdAt: "2025-12-10T09:00:00+03:30",
    });
    await mockBusinessManagementService.createManualBooking("aria-beauty", manualInput({
      customerPhone: otherPhone,
      startsAt: "2025-12-13T16:00:00+03:30",
    }));
    expect(readSmsMessages().filter((message) => message.businessId === "aria-beauty")).toHaveLength(1);
  });

  it("notifies app accounts in-app instead of SMS and links by account id", async () => {
    writeJson("session", owner);
    writeBookings([]);
    const account = listMockAccounts().find((item) => item.role === "customer")!;
    const created = await mockBusinessManagementService.createManualBooking("aria-beauty", manualInput({
      customerPhone: account.phone,
    }));
    expect(created.customerId).toBe(account.id);
    expect(readSmsMessages()).toHaveLength(0);
  });

  it("lets staff book only for their own staff record", async () => {
    writeJson("session", staff);
    writeBookings([]);
    await expect(mockBusinessManagementService.createManualBooking("aria-beauty", manualInput({
      staffId: "staff-maryam",
    }))).rejects.toThrow("business:forbidden");
    const created = await mockBusinessManagementService.createManualBooking("aria-beauty", manualInput());
    expect(created.staffId).toBe("staff-ali");
  });

  it("links manual bookings at signup without blocking or earning referral rewards", async () => {
    writeJson("session", owner);
    writeBookings([]);
    const manual = await mockBusinessManagementService.createManualBooking("aria-beauty", manualInput({
    }));
    expect(manual.customerId).not.toBe("customer-ali");

    const aliCode = referralCodeForOwner("user", "customer-ali");
    const created = await mockAuthService.completeOnboarding(GUEST_PHONE, "customer", undefined, aliCode);
    const userId = created.session.userId;
    expect(userId).toBeTruthy();

    const linked = readBookings().find((booking) => booking.id === manual.id)!;
    expect(linked.customerId).toBe(userId);
    expect(readBusinessCustomers().find((customer) => customer.phone === GUEST_PHONE)?.customerId).toBe(userId);

    // The business code in the SMS did not block applying a referral code…
    const record = readReferralRecords().find((item) => item.inviteeUserId === userId);
    expect(record).toMatchObject({ status: "registered", referrerId: "customer-ali" });

    // …and completing the manual booking does not qualify the invite (D138: online only).
    writeJson("session", owner);
    await mockBusinessManagementService.updateBookingStatus("aria-beauty", manual.id, "in_progress");
    await mockBusinessManagementService.updateBookingStatus("aria-beauty", manual.id, "completed");
    expect(readReferralRecords().find((item) => item.inviteeUserId === userId)?.status).toBe("registered");
  });

  it("allows a referral code after signup when only manual bookings exist", async () => {
    writeJson("session", owner);
    writeBookings([]);
    await mockBusinessManagementService.createManualBooking("aria-beauty", manualInput());
    const created = await mockAuthService.completeOnboarding(GUEST_PHONE, "customer");
    const outcome = applyReferralCodeForUser(
      created.session.userId!,
      referralCodeForOwner("user", "customer-ali"),
    );
    expect(outcome.ok).toBe(true);
  });
});
