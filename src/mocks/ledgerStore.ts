import { readJson, writeJson } from "./store";
import { relativeSeedBookings } from "./bookingFixtures";
import { manualBookingEntry, paymentLedgerEntries, refundLedgerEntries } from "@/lib/ledger";
import type { Booking, LedgerEntry } from "@/types/models";

function refundEntriesFor(booking: Booking): LedgerEntry[] {
  const refund = booking.refundedAmount ?? 0;
  if (booking.source === "manual" && booking.status === "cancelled") {
    return refundLedgerEntries(booking, 0, booking.createdAt);
  }
  if (refund > 0) return refundLedgerEntries(booking, refund, booking.createdAt);
  // Terminal coupon bookings with a zero refund still need their adjustment
  // entries (subsidy reversal + commission/share recomputed on retained).
  if (booking.paidTotal > 0 && (booking.status === "cancelled" || booking.status === "no_show")) {
    return refundLedgerEntries(booking, 0, booking.createdAt);
  }
  return [];
}

function ledgerForBookings(bookings: readonly Booking[]): LedgerEntry[] {
  return bookings.flatMap((booking) => [
    ...(booking.paidTotal > 0 ? paymentLedgerEntries(booking, booking.createdAt) : []),
    ...(booking.source === "manual" ? [manualBookingEntry(booking, booking.createdAt)] : []),
    ...refundEntriesFor(booking),
  ]);
}

export function readLedgerEntries(): LedgerEntry[] {
  const stored = readJson<LedgerEntry[] | null>("ledger", null);
  if (Array.isArray(stored)) return stored;
  // An explicitly stored booking collection is authoritative; never mix its
  // finance with unrelated seed bookings. Untouched mocks use rebased seeds.
  const bookings = readJson<Booking[] | null>("bookings", null);
  return ledgerForBookings(Array.isArray(bookings) ? bookings : relativeSeedBookings());
}

export function writeLedgerEntries(entries: LedgerEntry[]): void {
  writeJson("ledger", entries);
}

/** Append only unseen event ids, so retries cannot duplicate commission or refunds. */
export function appendLedgerEntries(additions: readonly LedgerEntry[]): LedgerEntry[] {
  const current = readLedgerEntries();
  const ids = new Set(current.map((item) => item.id));
  const missing = additions.filter((item) => !ids.has(item.id));
  if (missing.length === 0) return current;
  const next = [...current, ...missing];
  writeLedgerEntries(next);
  return next;
}

/** Backfill paid/refunded bookings saved by an earlier phase, once. */
export function ensureLedgerForBookings(bookings: readonly Booking[]): LedgerEntry[] {
  const current = readLedgerEntries();
  const ids = new Set(current.map((item) => item.id));
  const additions: LedgerEntry[] = [];
  for (const booking of bookings) {
    const candidates = [
      ...(booking.paidTotal > 0 ? paymentLedgerEntries(booking, booking.createdAt) : []),
      ...(booking.source === "manual" ? [manualBookingEntry(booking, booking.createdAt)] : []),
      ...refundEntriesFor(booking),
    ];
    for (const item of candidates) {
      if (!ids.has(item.id)) {
        ids.add(item.id);
        additions.push(item);
      }
    }
  }
  if (additions.length > 0) writeLedgerEntries([...current, ...additions]);
  return additions.length > 0 ? [...current, ...additions] : current;
}
