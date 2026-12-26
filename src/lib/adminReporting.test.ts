import { describe, expect, it } from "vitest";
import { buildAdminReport } from "@/lib/adminReporting";
import type { AdminUser, Booking, BusinessDetail, FinanceData } from "@/types/models";

const booking = (id: string, createdAt: string, startsAt: string, status: Booking["status"] = "confirmed") =>
  ({ id, createdAt, startsAt, status }) as Booking;

const finance = {
  entries: [
    { id: "payment-current", businessId: "b", type: "online_payment", amount: 1_000, status: "settled", createdAt: "2025-12-11T10:00:00+03:30" },
    { id: "fee-current", businessId: "b", type: "commission", amount: -100, status: "settled", createdAt: "2025-12-11T10:00:00+03:30" },
    { id: "reversal-current", businessId: "b", type: "commission_reversal", amount: 10, status: "settled", createdAt: "2025-12-11T11:00:00+03:30" },
    { id: "refund-current", businessId: "b", type: "refund", amount: -200, status: "settled", createdAt: "2025-12-11T11:00:00+03:30" },
    { id: "payment-previous", businessId: "b", type: "online_payment", amount: 500, status: "settled", createdAt: "2025-12-08T10:00:00+03:30" },
    { id: "fee-previous", businessId: "b", type: "commission", amount: -50, status: "settled", createdAt: "2025-12-08T10:00:00+03:30" },
    { id: "pending", businessId: "b", type: "online_payment", amount: 9_000, status: "pending", createdAt: "2025-12-11T10:00:00+03:30" },
  ],
} as FinanceData;

describe("admin reporting periods", () => {
  it("uses booking creation time for flows and cumulative live balances for accounts", () => {
    const report = buildAdminReport({
      range: { from: "2025-12-10", to: "2025-12-12" },
      bookings: [
        booking("current", "2025-12-11T10:00:00+03:30", "2025-12-20T10:00:00+03:30"),
        booking("previous", "2025-12-08T10:00:00+03:30", "2025-12-11T10:00:00+03:30", "completed"),
        booking("outside", "2025-12-20T10:00:00+03:30", "2025-12-11T10:00:00+03:30"),
      ],
      finance,
      businesses: [
        { id: "old-approved", status: "approved", createdAt: "2025-12-01T10:00:00+03:30" } as BusinessDetail,
        { id: "new-approved", status: "approved", createdAt: "2025-12-11T10:00:00+03:30" } as BusinessDetail,
        { id: "pending", status: "pending", createdAt: "2025-12-11T10:00:00+03:30" } as BusinessDetail,
      ],
      users: [
        { id: "legacy-customer", role: "customer", active: true } as AdminUser,
        { id: "new-staff", role: "staff", active: true, createdAt: "2025-12-11T10:00:00+03:30" } as AdminUser,
        { id: "inactive-customer", role: "customer", active: false, createdAt: "2025-12-11T10:00:00+03:30" } as AdminUser,
        { id: "owner", role: "business", active: true, createdAt: "2025-12-11T10:00:00+03:30" } as AdminUser,
      ],
    });

    expect(report.currentBookings.map((item) => item.id)).toEqual(["current"]);
    expect(report.metrics.bookings).toMatchObject({ value: 1, previous: 1 });
    expect(report.metrics.revenue).toMatchObject({ value: 800, previous: 500 });
    expect(report.metrics.fee).toMatchObject({ value: 90, previous: 50 });
    expect(report.metrics.businesses).toMatchObject({ value: 2, previous: 1, series: [1, 2, 2], previousSeries: [1, 1, 1] });
    expect(report.metrics.users).toMatchObject({ value: 2, previous: 1, series: [1, 2, 2], previousSeries: [1, 1, 1] });
    expect(report.statusCounts.confirmed).toBe(1);
    expect(report.points.at(-1)).toMatchObject({ bookings: 0, revenue: 0, fee: 0, businesses: 2, users: 2 });
  });
});
