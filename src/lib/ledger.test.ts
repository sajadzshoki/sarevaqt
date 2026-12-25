import { describe, expect, it } from "vitest";
import { paymentLedgerEntries, refundLedgerEntries, summarizeLedger } from "./ledger";
import type { Booking } from "@/types/models";

const booking = {
  id: "booking-multi",
  businessId: "business-test",
  depositAmount: 350_000,
  commissionRate: 10,
} as Booking;

describe("payment and commission ledger", () => {
  it("records commission on a successful aggregate deposit payment", () => {
    const entries = paymentLedgerEntries(booking, "2025-12-10T09:41:00+03:30");
    expect(entries.map((entry) => [entry.type, entry.amount])).toEqual([
      ["online_payment", 350_000],
      ["commission", -35_000],
      ["business_share", 315_000],
    ]);
  });

  it("reverses commission proportionally and preserves the retained business share", () => {
    const payment = paymentLedgerEntries(booking, "2025-12-10T09:41:00+03:30");
    const refund = refundLedgerEntries(booking, 87_500, "2025-12-10T10:00:00+03:30");
    expect(refund.map((entry) => [entry.type, entry.amount])).toEqual([
      ["refund", -87_500],
      ["commission_reversal", 8_750],
      ["business_share", -78_750],
    ]);
    const summary = summarizeLedger([...payment, ...refund], "2025-12-10T10:00:00+03:30", "all");
    expect(summary).toMatchObject({
      onlinePayments: 350_000,
      grossCommission: 35_000,
      commissionReversed: 8_750,
      commission: 26_250,
      refunds: 87_500,
      businessShare: 236_250,
    });
  });

  it("does not create commission without a deposit and filters month versus all time", () => {
    expect(paymentLedgerEntries({ ...booking, depositAmount: 0 }, "2025-12-10T09:41:00+03:30")).toEqual([]);
    const entries = paymentLedgerEntries(booking, "2025-11-10T09:41:00+03:30");
    expect(summarizeLedger(entries, "2025-12-10T10:00:00+03:30", "month").onlinePayments).toBe(0);
    expect(summarizeLedger(entries, "2025-12-10T10:00:00+03:30", "all").onlinePayments).toBe(350_000);
  });
});
