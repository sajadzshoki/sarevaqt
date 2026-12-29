import { eligibleSettlementRows, settlementRowsTotal } from "@/lib/settlement";
import { pendingSettlementRequest, readSettlements, readSettlementReversals } from "@/mocks/settlementStore";
import type {
  AdminSettlementOverview,
  Booking,
  BusinessDetail,
  LedgerEntry,
  SettlementData,
} from "@/types/models";

export function settlementDataForBusiness(
  business: BusinessDetail,
  entries: readonly LedgerEntry[],
  bookings: readonly Booking[],
): SettlementData {
  const settlements = readSettlements();
  const reversals = readSettlementReversals();
  const businessEntries = entries.filter((entry) => entry.businessId === business.id);
  const eligibleRows = eligibleSettlementRows(businessEntries, bookings, settlements, reversals);
  const history = settlements
    .filter((record) => record.businessId === business.id)
    .map((settlement) => {
      const reversal = reversals.find((item) => item.settlementId === settlement.id);
      return { settlement, reversal, status: reversal ? "reversed" as const : "settled" as const };
    })
    .sort((a, b) => b.settlement.createdAt.localeCompare(a.settlement.createdAt));
  return {
    businessId: business.id,
    businessName: business.name,
    eligibleRows,
    eligibleTotal: settlementRowsTotal(eligibleRows),
    pendingRequest: pendingSettlementRequest(business.id),
    history,
  };
}

export function adminSettlementOverview(
  businesses: readonly BusinessDetail[],
  entries: readonly LedgerEntry[],
  bookings: readonly Booking[],
): AdminSettlementOverview {
  const rows = businesses.map((business) => settlementDataForBusiness(business, entries, bookings));
  return {
    businesses: rows,
    totalEligible: rows.reduce((total, row) => total + row.eligibleTotal, 0),
  };
}
