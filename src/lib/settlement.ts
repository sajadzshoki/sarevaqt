import type { Booking, LedgerEntry, SettlementEligibleRow, SettlementRecord, SettlementReversalRecord } from "@/types/models";

/**
 * Return complete, still-unsettled business-share groups. A group with any row
 * already in a settlement is excluded, preventing both double settlement and
 * partial settlement of a booking after a refund.
 */
export function eligibleSettlementRows(
  entries: readonly LedgerEntry[],
  bookings: readonly Booking[],
  settlements: readonly SettlementRecord[],
  reversals: readonly SettlementReversalRecord[] = [],
): SettlementEligibleRow[] {
  const bookingById = new Map(bookings.map((booking) => [booking.id, booking]));
  // External settlement is authoritative only in settlement records. Ledger
  // `status: "settled"` below means the accounting event is final, not that a
  // bank payment has already been recorded.
  const reversedSettlementIds = new Set(reversals.map((record) => record.settlementId));
  const recordedSettlementEntryIds = new Set(settlements
    .filter((record) => !reversedSettlementIds.has(record.id))
    .flatMap((record) => record.ledgerEntryIds));
  const groups = new Map<string, LedgerEntry[]>();
  for (const entry of entries) {
    if (entry.type !== "business_share" || !entry.bookingId) continue;
    const booking = bookingById.get(entry.bookingId);
    if (!booking || booking.businessId !== entry.businessId) continue;
    if (!["completed", "cancelled", "no_show"].includes(booking.status)) continue;
    const group = groups.get(booking.id) ?? [];
    group.push(entry);
    groups.set(booking.id, group);
  }

  const rows: SettlementEligibleRow[] = [];
  for (const [bookingId, group] of groups) {
    const booking = bookingById.get(bookingId)!;
    if (group.some((entry) => entry.status !== "settled" || recordedSettlementEntryIds.has(entry.id))) continue;
    const amount = group.reduce((total, entry) => total + entry.amount, 0);
    // Fully refunded/no-retained-value bookings need no external settlement.
    if (amount <= 0) continue;
    for (const entry of [...group].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))) {
      rows.push({
        ledgerEntryId: entry.id,
        bookingId,
        businessId: entry.businessId,
        bookingStatus: booking.status,
        amount: entry.amount,
        createdAt: entry.createdAt,
      });
    }
  }
  return rows.sort((a, b) => a.businessId.localeCompare(b.businessId)
    || a.bookingId.localeCompare(b.bookingId) || a.createdAt.localeCompare(b.createdAt));
}

export function settlementRowsTotal(rows: readonly SettlementEligibleRow[]): number {
  return rows.reduce((total, row) => total + row.amount, 0);
}
