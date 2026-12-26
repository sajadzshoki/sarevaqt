import { describe, expect, it } from "vitest";
import { eligibleSettlementRows, settlementRowsTotal } from "./settlement";
import type { Booking, LedgerEntry, SettlementRecord } from "@/types/models";

function booking(status: Booking["status"], id = "booking-1"): Booking {
  return { id, businessId: "business-1", status } as Booking;
}

function entry(id: string, amount: number, type: LedgerEntry["type"] = "business_share", status: LedgerEntry["status"] = "settled"): LedgerEntry {
  return { id, bookingId: "booking-1", businessId: "business-1", type, amount, status, createdAt: "2025-12-10T10:00:00.000Z" };
}

describe("settlement eligibility", () => {
  it("uses net retained business share for completed and partially refunded bookings", () => {
    const rows = eligibleSettlementRows([
      entry("payment-share", 90000),
      entry("refund-share", -20000),
    ], [booking("cancelled")], []);
    expect(rows.map((row) => row.ledgerEntryId)).toEqual(["payment-share", "refund-share"]);
    expect(settlementRowsTotal(rows)).toBe(70000);
    expect(eligibleSettlementRows([entry("completed-share", 90000)], [booking("completed", "booking-1")], []))
      .toHaveLength(1);
  });

  it("makes rows eligible again after an external settlement is reversed", () => {
    const shareEntry = entry("share", 90000);
    const completedBooking = booking("completed");
    const settlement: SettlementRecord = {
      id: "settlement-1", businessId: "business-1", ledgerEntryIds: ["share"], amount: 90000,
      settlementDate: "2025-12-10", bankReference: "bank-1", createdAt: "2025-12-10T11:00:00.000Z", createdBy: "admin-1",
    };
    expect(eligibleSettlementRows([shareEntry], [completedBooking], [settlement])).toEqual([]);
    const rows = eligibleSettlementRows([shareEntry], [completedBooking], [settlement], [{
      id: "reversal-1", settlementId: "settlement-1", reason: "wrong bank reference",
      createdAt: "2025-12-11T11:00:00.000Z", createdBy: "admin-1",
    }]);
    expect(rows.map((row) => row.ledgerEntryId)).toEqual(["share"]);
    expect(shareEntry.status).toBe("settled");
  });

  it("separates accounting finality from external settlement and excludes ineligible groups", () => {
    expect(eligibleSettlementRows([entry("share", 0)], [booking("cancelled")], [])).toEqual([]);
    expect(eligibleSettlementRows([entry("pending", 90000, "business_share", "pending")], [booking("completed")], [])).toEqual([]);
    expect(eligibleSettlementRows([entry("package", 500000, "package_sale")], [booking("completed")], [])).toEqual([]);
    const settled: SettlementRecord = {
      id: "settlement-1", businessId: "business-1", ledgerEntryIds: ["share"], amount: 90000,
      settlementDate: "2025-12-10", bankReference: "bank-1", createdAt: "2025-12-10T11:00:00.000Z", createdBy: "admin-1",
    };
    const finalEntry = entry("share", 90000);
    expect(eligibleSettlementRows([finalEntry], [booking("completed")], [settled])).toEqual([]);
    // Recording an external settlement does not rewrite the accounting row.
    expect(finalEntry.status).toBe("settled");
  });
});
